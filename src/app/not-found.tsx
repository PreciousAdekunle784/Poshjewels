import StoreLayout from "./(store)/layout";
import StoreNotFound from "./(store)/not-found";

/** Unmatched URLs still get the full storefront chrome. */
export default function NotFound() {
  return (
    <StoreLayout>
      <StoreNotFound />
    </StoreLayout>
  );
}
