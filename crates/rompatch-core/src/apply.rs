//! High-level orchestration: take a ROM and a patch, optionally strip the
//! ROM header, verify input hashes, apply the patch, fix cartridge
//! checksums, verify output hashes, and re-attach the header.
//!
//! [`run`] is byte-oriented: it does no file I/O. CLI and GUI front-ends
//! read paths, call [`run`], and write the resulting bytes themselves.

use core::fmt;
use std::ffi::OsString;
use std::path::{Path, PathBuf};

use crate::checksum_fix::{self, ChecksumFamily};
use crate::error::PatchError;
use crate::format::{self, FormatKind};
use crate::hash;
use crate::header::{self, HeaderKind};

/// One of the four hash algorithms accepted in a [`HashSpec`].
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
pub enum HashAlgo {
    Crc32,
    Md5,
    Sha1,
    Adler32,
}

impl HashAlgo {
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Crc32 => "crc32",
            Self::Md5 => "md5",
            Self::Sha1 => "sha1",
            Self::Adler32 => "adler32",
        }
    }

    #[must_use]
    pub fn parse(name: &str) -> Option<Self> {
        match name.to_ascii_lowercase().as_str() {
            "crc32" => Some(Self::Crc32),
            "md5" => Some(Self::Md5),
            "sha1" => Some(Self::Sha1),
            "adler32" => Some(Self::Adler32),
            _ => None,
        }
    }

    /// Compute the hash of `bytes` and return its canonical lowercase
    /// hex representation.
    #[must_use]
    pub fn compute_hex(self, bytes: &[u8]) -> String {
        match self {
            Self::Crc32 => format!("{:08x}", hash::crc32(bytes)),
            Self::Md5 => hash::hex(&hash::md5(bytes)),
            Self::Sha1 => hash::hex(&hash::sha1(bytes)),
            Self::Adler32 => format!("{:08x}", hash::adler32(bytes)),
        }
    }
}

/// Expected hash for one side of a patch operation.
#[derive(Debug, Clone, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
pub struct HashSpec {
    pub algo: HashAlgo,
    /// Hex digest. Comparisons normalize both sides (trim + ASCII
    /// lowercase), so callers may pass either case.
    pub expected_hex: String,
}

impl HashSpec {
    /// Parse the CLI form `algo:hex` (e.g. `sha1:da39a3ee...`).
    pub fn parse(spec: &str) -> core::result::Result<Self, ApplyError> {
        let (algo, expected) = spec
            .split_once(':')
            .ok_or_else(|| ApplyError::InvalidHashSpec(spec.to_string()))?;
        let algo =
            HashAlgo::parse(algo).ok_or_else(|| ApplyError::InvalidHashSpec(algo.to_string()))?;
        Ok(Self {
            algo,
            expected_hex: expected.trim().to_ascii_lowercase(),
        })
    }
}

/// Which side of the patch operation a [`HashSpec`] was checking.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
pub enum HashCheckKind {
    Input,
    Output,
}

impl HashCheckKind {
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Input => "input",
            Self::Output => "output",
        }
    }
}

/// Inputs to [`run`].
#[derive(Debug, Clone, Default)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
pub struct ApplyOptions {
    pub strip_header: bool,
    pub fix_checksum: bool,
    pub verify_input: Option<HashSpec>,
    pub verify_output: Option<HashSpec>,
    pub format_override: Option<FormatKind>,
    /// Downgrade every hash check (patch-embedded checksums and the
    /// `verify_*` specs) from a hard error to a warning collected in
    /// [`ApplyOutcome::hash_warnings`]. Meant to be set only after the user
    /// explicitly confirms patching a non-matching ROM; structural checks
    /// (sizes, offsets, encoding) still fail hard.
    #[cfg_attr(feature = "serde", serde(default))]
    pub ignore_hash_mismatch: bool,
}

/// Result of a successful [`run`] call.
#[derive(Debug, Clone)]
pub struct ApplyOutcome {
    pub format: FormatKind,
    /// Final ROM bytes (header re-attached if it was stripped).
    pub output: Vec<u8>,
    /// `Some(kind)` if a header was detected and stripped before patching.
    pub stripped_header: Option<HeaderKind>,
    /// `Some(family)` if [`ApplyOptions::fix_checksum`] was set and a
    /// known cartridge family was detected.
    pub fixed_checksum: Option<ChecksumFamily>,
    /// Human-readable hash mismatches that were bypassed because
    /// [`ApplyOptions::ignore_hash_mismatch`] was set. Empty when every
    /// check passed.
    pub hash_warnings: Vec<String>,
}

/// Errors returned by [`run`].
#[derive(Debug, Clone)]
pub enum ApplyError {
    Patch(PatchError),
    UnknownFormat,
    UnknownFormatName(String),
    InvalidHashSpec(String),
    HashMismatch {
        kind: HashCheckKind,
        algo: HashAlgo,
        expected: String,
        actual: String,
    },
}

impl fmt::Display for ApplyError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Patch(e) => write!(f, "{e}"),
            Self::UnknownFormat => f.write_str("unknown patch format (no recognized magic bytes)"),
            Self::UnknownFormatName(name) => write!(f, "unknown format name: {name}"),
            Self::InvalidHashSpec(s) => write!(f, "invalid hash spec: {s}"),
            Self::HashMismatch {
                kind,
                algo,
                expected,
                actual,
            } => write!(
                f,
                "{} {} hash mismatch: expected {expected}, got {actual}",
                kind.name(),
                algo.name()
            ),
        }
    }
}

impl ApplyError {
    /// True when the failure is a hash/checksum mismatch that
    /// [`ApplyOptions::ignore_hash_mismatch`] would have bypassed.
    #[must_use]
    pub fn is_hash_mismatch(&self) -> bool {
        match self {
            Self::HashMismatch { .. } => true,
            Self::Patch(e) => e.is_hash_mismatch(),
            _ => false,
        }
    }
}

impl std::error::Error for ApplyError {}

impl From<PatchError> for ApplyError {
    fn from(e: PatchError) -> Self {
        Self::Patch(e)
    }
}

/// Run the full apply pipeline against the given ROM and patch bytes.
pub fn run(
    rom: &[u8],
    patch: &[u8],
    opts: &ApplyOptions,
) -> core::result::Result<ApplyOutcome, ApplyError> {
    let (stripped_header, body): (Option<HeaderKind>, &[u8]) = if opts.strip_header {
        match header::detect(rom) {
            Some(kind) => {
                let (_h, b) = header::split(rom, kind);
                (Some(kind), b)
            }
            None => (None, rom),
        }
    } else {
        (None, rom)
    };

    let mut hash_warnings = Vec::new();

    if let Some(spec) = &opts.verify_input {
        if let Err(e) = verify(body, spec, HashCheckKind::Input) {
            if opts.ignore_hash_mismatch {
                hash_warnings.push(e.to_string());
            } else {
                return Err(e);
            }
        }
    }

    let kind = opts
        .format_override
        .or_else(|| format::detect(patch))
        .ok_or(ApplyError::UnknownFormat)?;

    let mut output = if opts.ignore_hash_mismatch {
        let (output, warnings) = kind.apply_lenient(patch, body)?;
        hash_warnings.extend(warnings.iter().map(ToString::to_string));
        output
    } else {
        kind.apply(patch, body)?
    };

    let fixed_checksum = if opts.fix_checksum {
        checksum_fix::sniff_and_fix(&mut output)
    } else {
        None
    };

    if let Some(spec) = &opts.verify_output {
        if let Err(e) = verify(&output, spec, HashCheckKind::Output) {
            if opts.ignore_hash_mismatch {
                hash_warnings.push(e.to_string());
            } else {
                return Err(e);
            }
        }
    }

    let final_output = if let Some(kind) = stripped_header {
        let (h, _) = header::split(rom, kind);
        let mut joined = Vec::with_capacity(h.len() + output.len());
        joined.extend_from_slice(h);
        joined.extend_from_slice(&output);
        joined
    } else {
        output
    };

    Ok(ApplyOutcome {
        format: kind,
        output: final_output,
        stripped_header,
        fixed_checksum,
        hash_warnings,
    })
}

fn verify(
    bytes: &[u8],
    spec: &HashSpec,
    kind: HashCheckKind,
) -> core::result::Result<(), ApplyError> {
    let actual = spec.algo.compute_hex(bytes);
    let expected = spec.expected_hex.trim().to_ascii_lowercase();
    if actual != expected {
        return Err(ApplyError::HashMismatch {
            kind,
            algo: spec.algo,
            expected,
            actual,
        });
    }
    Ok(())
}

/// Suggested output path for a ROM + patch operation: `<stem>.patched.<ext>`
/// next to the input ROM. Shared by the CLI and the Tauri IPC layer so both
/// suggest the same name.
#[must_use]
pub fn default_output_path(rom_path: &Path) -> PathBuf {
    let stem = rom_path
        .file_stem()
        .map_or_else(OsString::new, OsString::from);
    let ext = rom_path.extension();
    let mut name = stem;
    name.push(".patched");
    if let Some(e) = ext {
        name.push(".");
        name.push(e);
    }
    let mut out = rom_path.to_path_buf();
    out.set_file_name(name);
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ips_identity_patch() -> Vec<u8> {
        // "PATCH" + "EOF" - a valid IPS patch with no records.
        let mut p = Vec::new();
        p.extend_from_slice(b"PATCH");
        p.extend_from_slice(b"EOF");
        p
    }

    #[test]
    fn empty_ips_patch_is_identity() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let outcome = run(&rom, &patch, &ApplyOptions::default()).unwrap();
        assert_eq!(outcome.format, FormatKind::Ips);
        assert_eq!(outcome.output, rom);
        assert!(outcome.stripped_header.is_none());
        assert!(outcome.fixed_checksum.is_none());
    }

    #[test]
    fn unknown_magic_returns_unknown_format() {
        let rom = vec![0u8; 16];
        let patch = b"\xDE\xAD\xBE\xEFhello".to_vec();
        let err = run(&rom, &patch, &ApplyOptions::default()).unwrap_err();
        assert!(matches!(err, ApplyError::UnknownFormat));
    }

    #[test]
    fn format_override_bypasses_detection() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            format_override: Some(FormatKind::Ips),
            ..ApplyOptions::default()
        };
        let outcome = run(&rom, &patch, &opts).unwrap();
        assert_eq!(outcome.format, FormatKind::Ips);
    }

    #[test]
    fn verify_input_mismatch_returns_error() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            verify_input: Some(HashSpec {
                algo: HashAlgo::Crc32,
                expected_hex: "deadbeef".into(),
            }),
            ..ApplyOptions::default()
        };
        let err = run(&rom, &patch, &opts).unwrap_err();
        assert!(matches!(
            err,
            ApplyError::HashMismatch {
                kind: HashCheckKind::Input,
                algo: HashAlgo::Crc32,
                ..
            }
        ));
    }

    #[test]
    fn verify_input_match_succeeds() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let crc = format!("{:08x}", hash::crc32(&rom));
        let opts = ApplyOptions {
            verify_input: Some(HashSpec {
                algo: HashAlgo::Crc32,
                expected_hex: crc,
            }),
            ..ApplyOptions::default()
        };
        run(&rom, &patch, &opts).unwrap();
    }

    #[test]
    fn hash_spec_parse_roundtrip() {
        let spec = HashSpec::parse("SHA1:DA39A3EE5E6B4B0D3255BFEF95601890AFD80709").unwrap();
        assert_eq!(spec.algo, HashAlgo::Sha1);
        assert_eq!(
            spec.expected_hex,
            "da39a3ee5e6b4b0d3255bfef95601890afd80709"
        );
    }

    #[test]
    fn hash_spec_parse_rejects_missing_colon() {
        let err = HashSpec::parse("sha1deadbeef").unwrap_err();
        assert!(matches!(err, ApplyError::InvalidHashSpec(_)));
    }

    #[test]
    fn format_kind_from_name_accepts_aliases() {
        assert_eq!(FormatKind::from_name("ips"), Some(FormatKind::Ips));
        assert_eq!(FormatKind::from_name("BSDIFF"), Some(FormatKind::Bdf));
        assert_eq!(FormatKind::from_name("aps_gba"), Some(FormatKind::ApsGba));
        assert_eq!(FormatKind::from_name("zzz"), None);
    }

    #[test]
    fn verify_input_normalizes_uppercase_expected_hex() {
        // Construct the HashSpec directly with uppercase hex (the IPC
        // deserialization path that bypasses `HashSpec::parse`). Verify
        // should still match against the canonical lowercase digest.
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let crc_upper = format!("{:08X}", hash::crc32(&rom));
        let opts = ApplyOptions {
            verify_input: Some(HashSpec {
                algo: HashAlgo::Crc32,
                expected_hex: crc_upper,
            }),
            ..ApplyOptions::default()
        };
        run(&rom, &patch, &opts).unwrap();
    }

    #[test]
    fn verify_output_normalizes_uppercase_sha1() {
        // Same fix on the output path, exercising a non-CRC32 algorithm to
        // catch any future divergence between the two verify call sites.
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let sha1_upper = hash::hex(&hash::sha1(&rom)).to_ascii_uppercase();
        let opts = ApplyOptions {
            verify_output: Some(HashSpec {
                algo: HashAlgo::Sha1,
                expected_hex: sha1_upper,
            }),
            ..ApplyOptions::default()
        };
        run(&rom, &patch, &opts).unwrap();
    }

    #[test]
    fn ignore_hash_mismatch_downgrades_verify_input_to_warning() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            verify_input: Some(HashSpec {
                algo: HashAlgo::Crc32,
                expected_hex: "deadbeef".into(),
            }),
            ignore_hash_mismatch: true,
            ..ApplyOptions::default()
        };
        let outcome = run(&rom, &patch, &opts).unwrap();
        assert_eq!(outcome.output, rom);
        assert_eq!(outcome.hash_warnings.len(), 1);
        assert!(outcome.hash_warnings[0].contains("input crc32 hash mismatch"));
    }

    #[test]
    fn ignore_hash_mismatch_downgrades_verify_output_to_warning() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            verify_output: Some(HashSpec {
                algo: HashAlgo::Sha1,
                expected_hex: "deadbeef".into(),
            }),
            ignore_hash_mismatch: true,
            ..ApplyOptions::default()
        };
        let outcome = run(&rom, &patch, &opts).unwrap();
        assert_eq!(outcome.hash_warnings.len(), 1);
        assert!(outcome.hash_warnings[0].contains("output sha1 hash mismatch"));
    }

    #[test]
    fn hash_warnings_empty_when_checks_pass() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            ignore_hash_mismatch: true,
            ..ApplyOptions::default()
        };
        let outcome = run(&rom, &patch, &opts).unwrap();
        assert!(outcome.hash_warnings.is_empty());
    }

    #[test]
    fn apply_error_classifies_hash_mismatches() {
        let hash_err = ApplyError::HashMismatch {
            kind: HashCheckKind::Input,
            algo: HashAlgo::Crc32,
            expected: "0".into(),
            actual: "1".into(),
        };
        assert!(hash_err.is_hash_mismatch());
        assert!(ApplyError::Patch(PatchError::InputHashMismatch {
            expected: 0,
            actual: 1
        })
        .is_hash_mismatch());
        assert!(ApplyError::Patch(PatchError::NoMatchingFile).is_hash_mismatch());
        assert!(!ApplyError::UnknownFormat.is_hash_mismatch());
        assert!(!ApplyError::Patch(PatchError::Truncated).is_hash_mismatch());
        assert!(!ApplyError::Patch(PatchError::InputSizeMismatch {
            expected: 0,
            actual: 1
        })
        .is_hash_mismatch());
    }

    #[test]
    fn verify_output_mismatch_returns_error() {
        let rom = vec![0xAB; 1024];
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            verify_output: Some(HashSpec {
                algo: HashAlgo::Sha1,
                expected_hex: "deadbeef".into(),
            }),
            ..ApplyOptions::default()
        };
        let err = run(&rom, &patch, &opts).unwrap_err();
        assert!(matches!(
            err,
            ApplyError::HashMismatch {
                kind: HashCheckKind::Output,
                algo: HashAlgo::Sha1,
                ..
            }
        ));
    }

    #[test]
    fn strip_and_reattach_round_trip() {
        // 32 KiB iNES-headered ROM. Strip + identity-patch + reattach must
        // produce the exact original bytes.
        let mut rom = Vec::with_capacity(16 + 32 * 1024);
        rom.extend_from_slice(b"NES\x1A");
        rom.extend_from_slice(&[0u8; 12]); // pad to 16-byte iNES header
        rom.resize(rom.len() + 32 * 1024, 0xAB);
        let patch = ips_identity_patch();
        let opts = ApplyOptions {
            strip_header: true,
            ..ApplyOptions::default()
        };
        let outcome = run(&rom, &patch, &opts).unwrap();
        assert_eq!(outcome.stripped_header, Some(HeaderKind::INes));
        assert_eq!(outcome.output, rom);
    }

    #[test]
    fn default_output_path_with_extension() {
        let out = default_output_path(Path::new("/tmp/game.gba"));
        assert_eq!(out, PathBuf::from("/tmp/game.patched.gba"));
    }

    #[test]
    fn default_output_path_without_extension() {
        let out = default_output_path(Path::new("/tmp/game"));
        assert_eq!(out, PathBuf::from("/tmp/game.patched"));
    }

    #[test]
    fn default_output_path_hidden_file() {
        // file_stem on ".config" returns ".config" with no extension,
        // so the suggestion is ".config.patched".
        let out = default_output_path(Path::new("/tmp/.config"));
        assert_eq!(out, PathBuf::from("/tmp/.config.patched"));
    }
}
