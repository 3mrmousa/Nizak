export default function generateSku(
  productSlug: string,
  color: string,
  size: string,
): string {
  const prefix = productSlug
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 4)
    .toUpperCase();
  const colorCode = color
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase();
  const sizeCode = size.replace(/[^a-zA-Z0-9]/g, "").toUpperCase();
  const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `${prefix}-${colorCode}-${sizeCode}-${randomSuffix}`;
}
