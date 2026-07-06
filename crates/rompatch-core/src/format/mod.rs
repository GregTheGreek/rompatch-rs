pub mod aps;
pub mod bdf;
pub mod bps;
pub mod ips;
pub mod pmsr;
pub mod ppf;
pub mod rup;
pub mod ups;

use crate::error::{PatchError, Result};

/// Policy for patch-embedded hash checks. Strict mode turns a mismatch into
/// an error; lenient mode records it in `warnings` and lets the apply
/// continue. Structural checks (sizes, offsets, encoding) are unaffected.
pub(crate) struct HashChecks {
    enforce: bool,
    pub(crate) warnings: Vec<PatchError>,
}

impl HashChecks {
    pub(crate) fn strict() -> Self {
        Self {
            enforce: true,
            warnings: Vec::new(),
        }
    }

    pub(crate) fn lenient() -> Self {
        Self {
            enforce: false,
            warnings: Vec::new(),
        }
    }

    pub(crate) fn enforcing(&self) -> bool {
        self.enforce
    }

    /// Fail with `err` in strict mode; record it and continue in lenient mode.
    pub(crate) fn record(&mut self, err: PatchError) -> Result<()> {
        if self.enforce {
            Err(err)
        } else {
            self.warnings.push(err);
            Ok(())
        }
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
#[cfg_attr(feature = "serde", derive(serde::Serialize, serde::Deserialize))]
pub enum FormatKind {
    Ips,
    Ups,
    Bps,
    Pmsr,
    ApsGba,
    ApsN64,
    Ppf,
    Rup,
    Bdf,
}

impl FormatKind {
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Ips => "IPS",
            Self::Ups => "UPS",
            Self::Bps => "BPS",
            Self::Pmsr => "PMSR",
            Self::ApsGba => "APS-GBA",
            Self::ApsN64 => "APS-N64",
            Self::Ppf => "PPF",
            Self::Rup => "RUP",
            Self::Bdf => "BDF",
        }
    }

    /// Parse a user-facing format name into a [`FormatKind`].
    ///
    /// Accepts case-insensitive variants and a few common aliases
    /// (`aps-gba`/`aps_gba`/`apsgba`, `bsdiff` for `bdf`).
    #[must_use]
    pub fn from_name(name: &str) -> Option<Self> {
        match name.to_ascii_lowercase().as_str() {
            "ips" => Some(Self::Ips),
            "ups" => Some(Self::Ups),
            "bps" => Some(Self::Bps),
            "pmsr" => Some(Self::Pmsr),
            "aps-gba" | "aps_gba" | "apsgba" => Some(Self::ApsGba),
            "aps-n64" | "aps_n64" | "apsn64" => Some(Self::ApsN64),
            "ppf" => Some(Self::Ppf),
            "rup" => Some(Self::Rup),
            "bdf" | "bsdiff" => Some(Self::Bdf),
            _ => None,
        }
    }

    /// Apply a patch of this format to `rom`, returning the patched output.
    ///
    /// Hash checks embedded in the patch are enforced; use
    /// [`FormatKind::apply_lenient`] to downgrade them to warnings.
    pub fn apply(self, patch: &[u8], rom: &[u8]) -> Result<Vec<u8>> {
        match self {
            Self::Ips => ips::apply(patch, rom),
            Self::Ups => ups::apply(patch, rom),
            Self::Bps => bps::apply(patch, rom),
            Self::Pmsr => pmsr::apply(patch, rom),
            Self::ApsGba => aps::apply_gba(patch, rom),
            Self::ApsN64 => aps::apply_n64(patch, rom),
            Self::Ppf => ppf::apply(patch, rom),
            Self::Rup => rup::apply(patch, rom),
            Self::Bdf => bdf::apply(patch, rom),
        }
    }

    /// Like [`FormatKind::apply`], but hash mismatches (patch-embedded CRC32
    /// and MD5 checks) are collected and returned alongside the output
    /// instead of aborting the apply. Structural checks (sizes, offsets,
    /// encoding) still fail hard.
    pub fn apply_lenient(self, patch: &[u8], rom: &[u8]) -> Result<(Vec<u8>, Vec<PatchError>)> {
        let mut checks = HashChecks::lenient();
        let output = match self {
            Self::Ips => ips::apply(patch, rom),
            Self::Ups => ups::apply_with(patch, rom, &mut checks),
            Self::Bps => bps::apply_with(patch, rom, &mut checks),
            Self::Pmsr => pmsr::apply_with(patch, rom, &mut checks),
            Self::ApsGba => aps::apply_gba(patch, rom),
            Self::ApsN64 => aps::apply_n64_with(patch, rom, &mut checks),
            Self::Ppf => ppf::apply(patch, rom),
            Self::Rup => rup::apply_with(patch, rom, &mut checks),
            Self::Bdf => bdf::apply(patch, rom),
        }?;
        Ok((output, checks.warnings))
    }
}

#[must_use]
pub fn detect(patch: &[u8]) -> Option<FormatKind> {
    if patch.starts_with(b"PATCH") {
        Some(FormatKind::Ips)
    } else if patch.starts_with(b"UPS1") {
        Some(FormatKind::Ups)
    } else if patch.starts_with(b"BPS1") {
        Some(FormatKind::Bps)
    } else if patch.starts_with(b"PMSR") {
        Some(FormatKind::Pmsr)
    } else if aps::is_n64(patch) {
        Some(FormatKind::ApsN64)
    } else if aps::is_gba(patch) {
        Some(FormatKind::ApsGba)
    } else if patch.starts_with(b"PPF") {
        Some(FormatKind::Ppf)
    } else if patch.starts_with(b"NINJA2") {
        Some(FormatKind::Rup)
    } else if patch.starts_with(b"BSDIFF40") {
        Some(FormatKind::Bdf)
    } else {
        None
    }
}

pub fn apply(patch: &[u8], rom: &[u8]) -> Result<Vec<u8>> {
    detect(patch)
        .ok_or(PatchError::InvalidMagic)?
        .apply(patch, rom)
}
