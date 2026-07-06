use std::fs;
use std::path::{Path, PathBuf};

use rompatch_core::apply::{self, ApplyError, ApplyOptions, HashSpec};
use rompatch_core::FormatKind;

use super::CommandError;

pub struct Args<'a> {
    pub rom_path: &'a Path,
    pub patch_path: &'a Path,
    pub out: Option<PathBuf>,
    pub strip_header: bool,
    pub fix_checksum: bool,
    pub verify_input: Option<String>,
    pub verify_output: Option<String>,
    pub format_override: Option<String>,
    pub force: bool,
}

pub fn run(args: Args<'_>) -> Result<(), CommandError> {
    let rom = fs::read(args.rom_path)?;
    let patch = fs::read(args.patch_path)?;

    let format_override = match args.format_override {
        Some(name) => {
            Some(FormatKind::from_name(&name).ok_or(ApplyError::UnknownFormatName(name))?)
        }
        None => None,
    };

    let opts = ApplyOptions {
        strip_header: args.strip_header,
        fix_checksum: args.fix_checksum,
        verify_input: args
            .verify_input
            .as_deref()
            .map(HashSpec::parse)
            .transpose()?,
        verify_output: args
            .verify_output
            .as_deref()
            .map(HashSpec::parse)
            .transpose()?,
        format_override,
        ignore_hash_mismatch: args.force,
    };

    let outcome = apply::run(&rom, &patch, &opts)?;

    for warning in &outcome.hash_warnings {
        eprintln!("warning: {warning} (ignored via --force)");
    }
    if let Some(kind) = outcome.stripped_header {
        eprintln!("stripped {} header", kind.name());
    }
    if let Some(family) = outcome.fixed_checksum {
        eprintln!("fixed {} checksum", family.name());
    }

    let out_path = args
        .out
        .unwrap_or_else(|| apply::default_output_path(args.rom_path));
    fs::write(&out_path, &outcome.output)?;

    eprintln!(
        "applied {} patch ({} bytes) -> {} ({} bytes)",
        outcome.format.name(),
        patch.len(),
        out_path.display(),
        outcome.output.len(),
    );
    Ok(())
}
