// ============================================================
// SETTINGS WINDOW
// Settings for the whole app (the gear button in the top bar).
// For now: how many Mantis Days make a full working day.
// They are saved with your data, so exports and backups keep them.
// ============================================================

async function openSettingsDialog() {
	const box = byId('sfDayTarget');
	box.value = dayTarget();
	const pressedSave = await openFormDialog(byId('settingsDlg'), box);
	if (!pressedSave) return;

	const newTarget = round2(toNumber(box.value));
	if (newTarget <= 0 || newTarget === dayTarget()) return;
	changeWithUndo('', () => {
		appData.settings.dayTarget = newTarget;
		return `A full day is now ${formatNumber(newTarget)} Mantis Days`;
	});
	redrawPage();
}

// ---------- Connect the button ----------
byId('settingsBtn').onclick = openSettingsDialog;
