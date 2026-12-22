use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Manager};

pub const MAX_SAVE_BYTES: usize = 15 * 1024 * 1024;
const MIGRATION_MARKER_FILE: &str = ".electron_migration_v1.json";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HydratedStoragePayload {
    pub save_path: String,
    pub legacy_save: Option<String>,
    pub slot_index: Option<String>,
    pub slots: HashMap<String, String>,
    pub slot_backups: HashMap<String, String>,
    pub settings: Option<String>,
    pub app_version: String,
    pub platform: String,
    pub migration_status: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ExportDialogResult {
    pub ok: bool,
    pub canceled: bool,
    pub file_path: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ImportDialogResult {
    pub ok: bool,
    pub canceled: bool,
    pub file_name: Option<String>,
    pub content: Option<String>,
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
struct MigrationMarker {
    version: u32,
    migrated_at_unix: u64,
    source_dir: String,
    copied_files: Vec<String>,
}

pub fn resolve_app_data_dir(app: &AppHandle) -> Result<PathBuf, String> {
    if let Ok(override_dir) = std::env::var("VIBE_CODE_USER_DATA_DIR") {
        let trimmed = override_dir.trim();
        if !trimmed.is_empty() {
            return Ok(PathBuf::from(trimmed));
        }
    }
    if let Ok(override_dir) = std::env::var("AIFACTORY_USER_DATA_DIR") {
        let trimmed = override_dir.trim();
        if !trimmed.is_empty() {
            return Ok(PathBuf::from(trimmed));
        }
    }
    app.path()
        .app_data_dir()
        .map_err(|e| format!("Failed to resolve app data dir: {e}"))
}

pub fn sanitize_slot_id(raw: &str) -> String {
    let cleaned: String = raw
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' || c == '-' {
                c
            } else {
                '_'
            }
        })
        .take(64)
        .collect();
    if cleaned.is_empty() || cleaned.chars().all(|c| c == '_') {
        "slot_default".to_string()
    } else {
        cleaned
    }
}

pub fn validate_json_object_payload(content: &str) -> Result<(), String> {
    let trimmed = content.trim();
    if trimmed.is_empty() {
        return Err("Payload cannot be empty.".to_string());
    }
    if content.len() > MAX_SAVE_BYTES {
        return Err(format!(
            "Payload exceeds maximum allowed size ({MAX_SAVE_BYTES} bytes)."
        ));
    }
    if !trimmed.starts_with('{') {
        return Err("Payload must be a JSON object.".to_string());
    }
    let parsed: serde_json::Value =
        serde_json::from_str(trimmed).map_err(|e| format!("Invalid JSON payload: {e}"))?;
    if !parsed.is_object() {
        return Err("Payload root must be a JSON object.".to_string());
    }
    Ok(())
}

pub fn save_file_path(base_dir: &Path) -> PathBuf {
    base_dir.join("saves").join("save_v2.json")
}

pub fn slot_index_path(base_dir: &Path) -> PathBuf {
    base_dir.join("saves").join("index.json")
}

pub fn slots_dir(base_dir: &Path) -> PathBuf {
    base_dir.join("saves").join("slots")
}

pub fn slot_file_path(base_dir: &Path, slot_id: &str) -> PathBuf {
    let safe_id = sanitize_slot_id(slot_id);
    slots_dir(base_dir).join(format!("{safe_id}.json"))
}

pub fn settings_file_path(base_dir: &Path) -> PathBuf {
    base_dir.join("settings.json")
}

pub fn write_file_atomic(target: &Path, content: &str) -> Result<(), String> {
    validate_json_object_payload(content)?;
    if let Some(parent) = target.parent() {
        fs::create_dir_all(parent)
            .map_err(|e| format!("Failed to create directory {}: {e}", parent.display()))?;
    }

    let tmp_path = PathBuf::from(format!("{}.tmp", target.display()));
    let bak_path = PathBuf::from(format!("{}.bak", target.display()));

    {
        let mut file = fs::File::create(&tmp_path)
            .map_err(|e| format!("Failed to create temp save {}: {e}", tmp_path.display()))?;
        file.write_all(content.as_bytes())
            .map_err(|e| format!("Failed to write temp save {}: {e}", tmp_path.display()))?;
        file.sync_all()
            .map_err(|e| format!("Failed to sync temp save {}: {e}", tmp_path.display()))?;
    }

    if target.exists() {
        if let Ok(existing) = fs::read_to_string(target) {
            if validate_json_object_payload(&existing).is_ok() {
                let _ = fs::copy(target, &bak_path);
            }
        }
    }

    if let Err(rename_err) = fs::rename(&tmp_path, target) {
        if target.exists() {
            fs::remove_file(target)
                .map_err(|e| format!("Failed replacing {}: {e}", target.display()))?;
            fs::rename(&tmp_path, target)
                .map_err(|e| format!("Failed moving temp file to {}: {e}", target.display()))?;
        } else {
            return Err(format!(
                "Failed to commit atomic save {}: {rename_err}",
                target.display()
            ));
        }
    }

    Ok(())
}

pub fn read_json_safe(target: &Path, prefer_backup: bool) -> Option<String> {
    let bak_path = PathBuf::from(format!("{}.bak", target.display()));
    let candidates: Vec<&Path> = if prefer_backup {
        vec![&bak_path]
    } else {
        vec![target, &bak_path]
    };

    for candidate in candidates {
        if !candidate.exists() {
            continue;
        }
        if let Ok(raw) = fs::read_to_string(candidate) {
            if validate_json_object_payload(&raw).is_ok() {
                return Some(raw);
            }
        }
    }
    None
}

fn unix_timestamp_secs() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

fn is_source_newer_or_missing_target(src: &Path, dst: &Path) -> bool {
    if !dst.exists() {
        return true;
    }
    let src_mod = fs::metadata(src).and_then(|m| m.modified()).ok();
    let dst_mod = fs::metadata(dst).and_then(|m| m.modified()).ok();
    match (src_mod, dst_mod) {
        (Some(s), Some(d)) => s > d,
        _ => false,
    }
}

fn copy_preserving_newer(
    src: &Path,
    dst: &Path,
    backup_dir: &Path,
    rel_name: &str,
    copied: &mut Vec<String>,
) {
    if !src.is_file() {
        return;
    }
    if !is_source_newer_or_missing_target(src, dst) {
        return;
    }
    if dst.exists() {
        let pre_bak = backup_dir.join("pre_existing").join(rel_name);
        if let Some(p) = pre_bak.parent() {
            let _ = fs::create_dir_all(p);
        }
        let _ = fs::copy(dst, &pre_bak);
    }
    let snap_bak = backup_dir.join("imported_source").join(rel_name);
    if let Some(p) = snap_bak.parent() {
        let _ = fs::create_dir_all(p);
    }
    let _ = fs::copy(src, &snap_bak);

    if let Some(p) = dst.parent() {
        let _ = fs::create_dir_all(p);
    }
    if fs::copy(src, dst).is_ok() {
        copied.push(rel_name.to_string());
    }
}

pub fn migrate_electron_saves_if_needed(
    target_dir: &Path,
    explicit_sources: Option<Vec<PathBuf>>,
) -> String {
    let marker_path = target_dir.join(MIGRATION_MARKER_FILE);
    if marker_path.exists() {
        return "already_migrated".to_string();
    }

    let mut candidates: Vec<PathBuf> = Vec::new();
    if let Some(list) = explicit_sources {
        candidates.extend(list);
    } else if let Ok(env_src) = std::env::var("VIBE_CODE_ELECTRON_MIGRATION_SOURCE") {
        let trimmed = env_src.trim();
        if !trimmed.is_empty() {
            candidates.push(PathBuf::from(trimmed));
        }
    } else if let Ok(appdata) = std::env::var("APPDATA") {
        let base = PathBuf::from(appdata);
        candidates.push(base.join("Vibe Code Simulator"));
        candidates.push(base.join("AI Factory Simulator"));
    }

    let chosen_source = candidates.into_iter().find(|dir| {
        if dir == target_dir || !dir.exists() {
            return false;
        }
        dir.join("saves").exists() || dir.join("settings.json").exists()
    });

    let Some(src_dir) = chosen_source else {
        return "no_electron_source".to_string();
    };

    if fs::create_dir_all(target_dir).is_err() {
        return "migration_mkdir_failed".to_string();
    }

    let ts = unix_timestamp_secs();
    let backup_dir = target_dir.join(format!("electron_import_backup_{ts}"));
    let mut copied_files = Vec::new();

    for rel in [
        "settings.json",
        "settings.json.bak",
        "saves/save_v2.json",
        "saves/save_v2.json.bak",
        "saves/index.json",
        "saves/index.json.bak",
    ] {
        copy_preserving_newer(
            &src_dir.join(rel),
            &target_dir.join(rel),
            &backup_dir,
            rel,
            &mut copied_files,
        );
    }

    let src_slots = src_dir.join("saves").join("slots");
    if src_slots.is_dir() {
        if let Ok(entries) = fs::read_dir(&src_slots) {
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_file() {
                    continue;
                }
                if let Some(name) = path.file_name().and_then(|n| n.to_str()) {
                    if name.ends_with(".json") || name.ends_with(".json.bak") {
                        let rel = format!("saves/slots/{name}");
                        copy_preserving_newer(
                            &path,
                            &target_dir.join(&rel),
                            &backup_dir,
                            &rel,
                            &mut copied_files,
                        );
                    }
                }
            }
        }
    }

    let marker = MigrationMarker {
        version: 1,
        migrated_at_unix: ts,
        source_dir: src_dir.to_string_lossy().to_string(),
        copied_files: copied_files.clone(),
    };
    if let Ok(json) = serde_json::to_string_pretty(&marker) {
        let _ = fs::write(&marker_path, json);
    }

    if copied_files.is_empty() {
        "migrated_empty".to_string()
    } else {
        format!("migrated_{}_files", copied_files.len())
    }
}

pub fn is_demo_identifier(identifier: &str) -> bool {
    identifier.ends_with(".demo")
}

#[tauri::command]
pub fn storage_hydrate_all(app: AppHandle) -> Result<HydratedStoragePayload, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    let migration_status = if is_demo_identifier(&app.config().identifier) {
        "skipped_in_demo_edition".to_string()
    } else {
        migrate_electron_saves_if_needed(&base_dir, None)
    };

    let legacy_save = read_json_safe(&save_file_path(&base_dir), false);
    let slot_index = read_json_safe(&slot_index_path(&base_dir), false);
    let settings = read_json_safe(&settings_file_path(&base_dir), false);

    let mut slots = HashMap::new();
    let mut slot_backups = HashMap::new();
    let dir = slots_dir(&base_dir);
    if dir.is_dir() {
        if let Ok(entries) = fs::read_dir(&dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if !path.is_file() {
                    continue;
                }
                let Some(file_name) = path.file_name().and_then(|n| n.to_str()) else {
                    continue;
                };
                if let Some(raw_id) = file_name.strip_suffix(".json") {
                    let safe_id = sanitize_slot_id(raw_id);
                    if let Some(payload) = read_json_safe(&path, false) {
                        slots.insert(safe_id.clone(), payload);
                    }
                    if let Some(bak_payload) = read_json_safe(&path, true) {
                        slot_backups.insert(safe_id, bak_payload);
                    }
                }
            }
        }
    }

    Ok(HydratedStoragePayload {
        save_path: save_file_path(&base_dir).to_string_lossy().to_string(),
        legacy_save,
        slot_index,
        slots,
        slot_backups,
        settings,
        app_version: app.package_info().version.to_string(),
        platform: std::env::consts::OS.to_string(),
        migration_status,
    })
}

#[tauri::command]
pub fn storage_read_save(app: AppHandle) -> Result<Option<String>, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    Ok(read_json_safe(&save_file_path(&base_dir), false))
}

#[tauri::command]
pub fn storage_write_save(app: AppHandle, json_string: String) -> Result<bool, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    write_file_atomic(&save_file_path(&base_dir), &json_string)?;
    Ok(true)
}

#[tauri::command]
pub fn storage_clear_save(app: AppHandle) -> Result<bool, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    let primary = save_file_path(&base_dir);
    for path in [
        primary.clone(),
        PathBuf::from(format!("{}.bak", primary.display())),
        PathBuf::from(format!("{}.tmp", primary.display())),
    ] {
        if path.exists() {
            let _ = fs::remove_file(path);
        }
    }
    Ok(true)
}

#[tauri::command]
pub fn storage_get_save_path(app: AppHandle) -> Result<String, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    Ok(save_file_path(&base_dir).to_string_lossy().to_string())
}

#[tauri::command]
pub fn slots_read_index(app: AppHandle) -> Result<Option<String>, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    Ok(read_json_safe(&slot_index_path(&base_dir), false))
}

#[tauri::command]
pub fn slots_write_index(app: AppHandle, json_string: String) -> Result<bool, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    write_file_atomic(&slot_index_path(&base_dir), &json_string)?;
    Ok(true)
}

#[tauri::command]
pub fn slots_read_slot(app: AppHandle, slot_id: String) -> Result<Option<String>, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    Ok(read_json_safe(&slot_file_path(&base_dir, &slot_id), false))
}

#[tauri::command]
pub fn slots_read_slot_backup(app: AppHandle, slot_id: String) -> Result<Option<String>, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    Ok(read_json_safe(&slot_file_path(&base_dir, &slot_id), true))
}

#[tauri::command]
pub fn slots_write_slot(
    app: AppHandle,
    slot_id: String,
    json_string: String,
) -> Result<bool, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    write_file_atomic(&slot_file_path(&base_dir, &slot_id), &json_string)?;
    Ok(true)
}

#[tauri::command]
pub fn slots_delete_slot(app: AppHandle, slot_id: String) -> Result<bool, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    let primary = slot_file_path(&base_dir, &slot_id);
    for path in [
        primary.clone(),
        PathBuf::from(format!("{}.bak", primary.display())),
        PathBuf::from(format!("{}.tmp", primary.display())),
    ] {
        if path.exists() {
            let _ = fs::remove_file(path);
        }
    }
    Ok(true)
}

#[tauri::command]
pub async fn slots_export_dialog(
    default_file_name: String,
    json_content: String,
) -> ExportDialogResult {
    if let Err(err) = validate_json_object_payload(&json_content) {
        return ExportDialogResult {
            ok: false,
            canceled: false,
            file_path: None,
            error: Some(err),
        };
    }

    let safe_name = default_file_name
        .chars()
        .filter(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '-' | '_'))
        .collect::<String>();
    let file_name = if safe_name.is_empty() {
        "vibe-code-simulator-save.aifs.json".to_string()
    } else {
        safe_name
    };

    let mut dialog = rfd::AsyncFileDialog::new()
        .set_title("Export Vibe Code Simulator Save")
        .set_file_name(&file_name)
        .add_filter("Vibe Code Simulator Save (*.aifs.json, *.json)", &["json"]);

    if let Ok(docs) = std::env::var("USERPROFILE") {
        let docs_dir = PathBuf::from(docs).join("Documents");
        if docs_dir.is_dir() {
            dialog = dialog.set_directory(docs_dir);
        }
    }

    let Some(handle) = dialog.save_file().await else {
        return ExportDialogResult {
            ok: false,
            canceled: true,
            file_path: None,
            error: None,
        };
    };

    let path = handle.path().to_path_buf();
    match fs::write(&path, json_content.as_bytes()) {
        Ok(()) => ExportDialogResult {
            ok: true,
            canceled: false,
            file_path: Some(path.to_string_lossy().to_string()),
            error: None,
        },
        Err(e) => ExportDialogResult {
            ok: false,
            canceled: false,
            file_path: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub async fn slots_import_dialog() -> ImportDialogResult {
    let dialog = rfd::AsyncFileDialog::new()
        .set_title("Import Vibe Code Simulator Save")
        .add_filter("Vibe Code Simulator Save (*.aifs.json, *.json)", &["json"]);

    let Some(handle) = dialog.pick_file().await else {
        return ImportDialogResult {
            ok: false,
            canceled: true,
            file_name: None,
            content: None,
            error: None,
        };
    };

    let path = handle.path().to_path_buf();
    match fs::metadata(&path) {
        Ok(meta) if meta.len() > MAX_SAVE_BYTES as u64 => {
            return ImportDialogResult {
                ok: false,
                canceled: false,
                file_name: None,
                content: None,
                error: Some("Selected file exceeds maximum save size (15 MB).".to_string()),
            };
        }
        Err(e) => {
            return ImportDialogResult {
                ok: false,
                canceled: false,
                file_name: None,
                content: None,
                error: Some(e.to_string()),
            };
        }
        _ => {}
    }

    match fs::read_to_string(&path) {
        Ok(content) => ImportDialogResult {
            ok: true,
            canceled: false,
            file_name: path
                .file_name()
                .and_then(|n| n.to_str())
                .map(|s| s.to_string()),
            content: Some(content),
            error: None,
        },
        Err(e) => ImportDialogResult {
            ok: false,
            canceled: false,
            file_name: None,
            content: None,
            error: Some(e.to_string()),
        },
    }
}

#[tauri::command]
pub fn settings_read(app: AppHandle) -> Result<Option<String>, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    Ok(read_json_safe(&settings_file_path(&base_dir), false))
}

#[tauri::command]
pub fn settings_write(app: AppHandle, json_string: String) -> Result<bool, String> {
    let base_dir = resolve_app_data_dir(&app)?;
    write_file_atomic(&settings_file_path(&base_dir), &json_string)?;
    Ok(true)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_temp_dir(label: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!(
            "vcs_tauri_test_{}_{}_{}",
            label,
            std::process::id(),
            unix_timestamp_secs()
        ));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn sanitize_slot_id_blocks_path_traversal() {
        assert_eq!(sanitize_slot_id("../../etc/passwd"), "______etc_passwd");
        assert_eq!(sanitize_slot_id("autosave"), "autosave");
        assert_eq!(sanitize_slot_id(".."), "slot_default");
        assert_eq!(sanitize_slot_id(""), "slot_default");
    }

    #[test]
    fn atomic_write_creates_backup_and_recovers_from_corrupt_primary() {
        let dir = make_temp_dir("atomic");
        let target = save_file_path(&dir);

        let v1 = r#"{"version":14,"money":1000}"#;
        let v2 = r#"{"version":14,"money":2500}"#;

        write_file_atomic(&target, v1).unwrap();
        assert_eq!(read_json_safe(&target, false).as_deref(), Some(v1));

        write_file_atomic(&target, v2).unwrap();
        assert_eq!(read_json_safe(&target, false).as_deref(), Some(v2));

        // Corrupt the primary file intentionally
        fs::write(&target, "{corrupt_json").unwrap();
        assert_eq!(read_json_safe(&target, false).as_deref(), Some(v1));

        let _ = fs::remove_dir_all(&dir);
    }

    #[test]
    fn electron_migration_is_non_destructive_and_idempotent() {
        let root = make_temp_dir("migrate");
        let electron_dir = root.join("electron_userdata");
        let tauri_dir = root.join("tauri_userdata");

        fs::create_dir_all(electron_dir.join("saves").join("slots")).unwrap();
        fs::write(
            electron_dir.join("settings.json"),
            r#"{"windowMode":"windowed","resolution":"1366x860"}"#,
        )
        .unwrap();
        fs::write(
            electron_dir.join("saves").join("save_v2.json"),
            r#"{"version":14,"money":4200}"#,
        )
        .unwrap();
        fs::write(
            electron_dir
                .join("saves")
                .join("slots")
                .join("autosave.json"),
            r#"{"version":14,"money":4200}"#,
        )
        .unwrap();

        let status1 = migrate_electron_saves_if_needed(&tauri_dir, Some(vec![electron_dir.clone()]));
        assert!(status1.starts_with("migrated_"));
        assert!(tauri_dir.join("settings.json").exists());
        assert!(tauri_dir.join("saves").join("save_v2.json").exists());
        assert!(tauri_dir
            .join("saves")
            .join("slots")
            .join("autosave.json")
            .exists());
        // Original Electron save remains untouched
        assert!(electron_dir.join("saves").join("save_v2.json").exists());

        // Second run must not duplicate or overwrite
        fs::write(
            tauri_dir.join("saves").join("save_v2.json"),
            r#"{"version":14,"money":9999}"#,
        )
        .unwrap();
        let status2 = migrate_electron_saves_if_needed(&tauri_dir, Some(vec![electron_dir.clone()]));
        assert_eq!(status2, "already_migrated");
        assert_eq!(
            fs::read_to_string(tauri_dir.join("saves").join("save_v2.json")).unwrap(),
            r#"{"version":14,"money":9999}"#
        );

        let _ = fs::remove_dir_all(&root);
    }

    #[test]
    fn demo_identifier_skips_electron_migration() {
        assert!(is_demo_identifier("com.aifactory.simulator.demo"));
        assert!(!is_demo_identifier("com.aifactory.simulator"));
    }
}
