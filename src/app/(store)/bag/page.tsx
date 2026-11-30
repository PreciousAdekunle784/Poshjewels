import type { Metadata } from "next";
import { BagView } from "./bag-view";

export const metadata: Metadata = { title: "Your bag", robots: { index: false } };

export default function BagPage() {
  return (
    <div className="container-lux pb-20 pt-8 lg:pt-14">
      <h1 className="caps t-campaign mb-8">Your bag</h1>
      <BagView />
    </div>
  );
}
