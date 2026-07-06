//! IPC-facing error type. Tauri serializes return values as JSON, so we
//! flatten Rust error variants down to a small struct the frontend can
//! switch on.

use serde::Serialize;

#[derive(Debug, thiserror::Error)]
pub enum GuiError {
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),
    #[error("{0}")]
    Apply(#[from] rompatch_core::ApplyError),
    #[error("{0}")]
    Patch(#[from] rompatch_core::PatchError),
    #[error("JSON error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("{0}")]
    Library(String),
    #[error("Tauri error: {0}")]
    Tauri(#[from] tauri::Error),
}

#[derive(Debug, Serialize)]
struct IpcError {
    kind: &'static str,
    message: String,
    /// True when the failure is a hash/checksum mismatch the user may
    /// deliberately override by retrying with
    /// `ApplyOptions::ignore_hash_mismatch`.
    hash_mismatch: bool,
}

impl serde::Serialize for GuiError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        let kind = match self {
            GuiError::Io(_) => "io",
            GuiError::Apply(_) => "apply",
            GuiError::Patch(_) => "patch",
            GuiError::Json(_) => "json",
            GuiError::Library(_) => "library",
            GuiError::Tauri(_) => "tauri",
        };
        let hash_mismatch = match self {
            GuiError::Apply(e) => e.is_hash_mismatch(),
            GuiError::Patch(e) => e.is_hash_mismatch(),
            _ => false,
        };
        IpcError {
            kind,
            message: self.to_string(),
            hash_mismatch,
        }
        .serialize(serializer)
    }
}

pub type GuiResult<T> = Result<T, GuiError>;
