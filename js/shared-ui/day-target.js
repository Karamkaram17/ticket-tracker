// ============================================================
// DAY TARGET
// A full working day is a number of Mantis Days (0.8 unless you change
// it in Settings). Day totals are coloured to help you, never to block:
//   less than a full day → orange ("under")
//   more than a full day → red    ("over")
//   exactly a full day   → no colour
// Weekends and days still to come, with nothing logged, are not coloured.
// ============================================================

function dayTarget() {
	return appData.settings.dayTarget;
}

// "under", "over" or "ok" for the total of one day
function dayCheck(total, date) {
	total = round2(total);
	const target = dayTarget();
	if (total === target) return 'ok';
	// Nothing logged on a weekend or a day still to come: nothing to say
	if (!total && (isWeekend(date) || date > today())) return 'ok';
	return total < target ? 'under' : 'over';
}

// The colour class for that check (see .day-under / .day-over in base.css)
function dayCheckClass(check) {
	if (check === 'under') return 'day-under';
	if (check === 'over') return 'day-over';
	return '';
}

// "0.2 MD less than a full day (0.8 MD)", for tooltips
function dayCheckText(total, check) {
	const difference = formatNumber(Math.abs(round2(total - dayTarget())));
	const fullDay = `a full day (${formatNumber(dayTarget())} MD)`;
	if (check === 'under') return `${difference} MD less than ${fullDay}`;
	if (check === 'over') return `${difference} MD more than ${fullDay}`;
	return total ? `Exactly ${fullDay}` : '';
}
