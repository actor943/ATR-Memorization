#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut builder = tauri::Builder::default().plugin(tauri_plugin_dialog::init());

    #[cfg(target_os = "android")]
    {
        builder = builder.plugin(tauri_plugin_android_fs::init());
    }

    builder
        .invoke_handler(tauri::generate_handler![write_backup_file, read_backup_file])
        .run(tauri::generate_context!())
        .expect("error while running ATR Memorization");
}

#[tauri::command]
fn write_backup_file(app: tauri::AppHandle, path: String, contents: String) -> Result<(), String> {
    #[cfg(target_os = "android")]
    {
        use std::io::Write;
        use std::path::Path;
        use tauri_plugin_android_fs::{AndroidFsExt, FileAccessMode, FsUri};

        let uri = if path.starts_with("content://") || path.starts_with("file://") {
            FsUri::from_uri(path)
        } else {
            FsUri::from_path(Path::new(&path))
        };

        let mut file = app
            .android_fs()
            .open_file(&uri, FileAccessMode::WriteTruncate)
            .map_err(|error| error.to_string())?;
        file.write_all(contents.as_bytes())
            .map_err(|error| error.to_string())?;
        file.flush().map_err(|error| error.to_string())?;
        Ok(())
    }

    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        use std::ffi::OsString;
        use std::path::PathBuf;

        let target = PathBuf::from(path);
        if let Some(parent) = target.parent() {
            if !parent.as_os_str().is_empty() {
                std::fs::create_dir_all(parent).map_err(|error| error.to_string())?;
            }
        }

        let mut temporary_name: OsString = target.as_os_str().to_os_string();
        temporary_name.push(".tmp");
        let temporary = PathBuf::from(temporary_name);

        std::fs::write(&temporary, contents.as_bytes()).map_err(|error| error.to_string())?;
        std::fs::rename(&temporary, &target).map_err(|error| error.to_string())?;
        Ok(())
    }
}

#[tauri::command]
fn read_backup_file(app: tauri::AppHandle, path: String) -> Result<String, String> {
    #[cfg(target_os = "android")]
    {
        use std::io::Read;
        use std::path::Path;
        use tauri_plugin_android_fs::{AndroidFsExt, FileAccessMode, FsUri};

        let uri = if path.starts_with("content://") || path.starts_with("file://") {
            FsUri::from_uri(path)
        } else {
            FsUri::from_path(Path::new(&path))
        };

        let mut file = app
            .android_fs()
            .open_file(&uri, FileAccessMode::Read)
            .map_err(|error| error.to_string())?;
        let mut contents = String::new();
        file.read_to_string(&mut contents)
            .map_err(|error| error.to_string())?;
        Ok(contents)
    }

    #[cfg(not(target_os = "android"))]
    {
        let _ = app;
        std::fs::read_to_string(path).map_err(|error| error.to_string())
    }
}
