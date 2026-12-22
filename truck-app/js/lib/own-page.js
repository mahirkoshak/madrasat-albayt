/** The driver's and the customer's own links show that page alone: ?as=driver&id=d1, ?as=customer&id=name. */
export const ownPage = ['driver', 'customer'].find(
  (x) => x === new URLSearchParams(globalThis.location?.search).get('as'),
);
