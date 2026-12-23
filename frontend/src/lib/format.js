const numberFormat = new Intl.NumberFormat();

export function formatNumber(value) {
    return numberFormat.format(Number(value ?? 0));
}

export function formatCount(value, singular, plural = `${singular}s`) {
    return `${formatNumber(value)} ${Number(value) === 1 ? singular : plural}`;
}
