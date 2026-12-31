# Backup and recovery

Everything lives on the device. There is no server copy, so a backup is the only safety net.

## What to back up
1. **JSON backup** — parent panel → النسخ الاحتياطي → «تنزيل نسخة JSON». Contains units, items,
   settings (including the PIN if set), progress, stars, the daily log, the error bank and reading
   questions. It does **not** contain the imported audio files.
2. **Content pack (ZIP)** — the same panel → «تصدير حزمة». Contains the units and items **plus the
   imported audio files**. Use this to move a unit to another device.
3. The **family token** and Worker URL, if you may need to set up a new device: they are in the
   parent panel and in the vault.

## How to restore
- JSON: parent panel → «استعادة نسخة» → choose the file. The app validates it first and asks for
  confirmation, then replaces the current data. Take a fresh backup before restoring an old one.
- Pack: parent panel → «استيراد حزمة». This **merges**: it adds what is missing and skips duplicates,
  and it never deletes content or resets progress.
- Both work on an older file: the app fills in anything a newer version added with safe defaults.

## If something looks broken
1. Do not clear the browser data or "reset site data" — that deletes the child's progress.
2. Export a JSON backup first, whatever the state.
3. Open parent panel → التشخيص and export the diagnostics report (no secrets inside).
4. Only then try a restore, and only from a backup you trust.

## Limits to know
- Browser storage can be evicted by the system when space is short. Keep a JSON backup off the device.
- A JSON backup does not include audio files; a pack does.
- The PIN in a backup is not encrypted.
