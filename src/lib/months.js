/* Month names — shared by the admin console and anything else that needs them.
   Matches the order used by the API, where month 1 = January. */
export const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function monthName(n) {
  return MONTHS[Number(n) - 1] || '';
}

export default MONTHS;
