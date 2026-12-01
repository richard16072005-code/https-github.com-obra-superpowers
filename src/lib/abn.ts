/** Australian Business Number checks (ATO checksum). */
const WEIGHTS = [10, 1, 3, 5, 7, 9, 11, 13, 15, 17, 19];

export function isValidAbn(input: string): boolean {
  const digits = input.replace(/\s/g, "");
  if (!/^\d{11}$/.test(digits)) return false;
  const nums = digits.split("").map(Number);
  nums[0] -= 1;
  return nums.reduce((sum, n, i) => sum + n * WEIGHTS[i], 0) % 89 === 0;
}

export function formatAbn(input: string): string {
  const d = input.replace(/\s/g, "");
  if (d.length !== 11) return input.trim();
  return `${d.slice(0, 2)} ${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8)}`;
}
