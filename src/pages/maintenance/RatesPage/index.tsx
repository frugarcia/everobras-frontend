import RatesPanel from "@/components/commercial/RatesPanel";
import TitleSegment from "@/components/TitleSegment";

export default function RatesPage() {
  return (
    <div className="flex w-full flex-col gap-6">
      <TitleSegment path="/mantenimiento/tarifas" />
      <div className="py-4">
        <RatesPanel
          owner={{}}
          title="Tarifa general"
          description="Se usa cuando ni la obra ni el cliente tienen un precio propio, que se indica en sus fichas."
        />
      </div>
    </div>
  );
}
