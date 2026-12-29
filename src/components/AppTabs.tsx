import {useEffect, useRef, type ReactNode} from "react";
import {useSearchParams} from "react-router-dom";
import {Tabs} from "@base-ui/react/tabs";

export interface AppTab {
  value: string;
  label: string;
  content: ReactNode;
}

/**
 * Pestañas de una ficha. La activa va en la URL (`?pestana=`): se puede enlazar
 * y se conserva al volver atrás. Solo se monta la que se ve.
 */
export default function AppTabs({tabs}: {tabs: AppTab[]}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get("pestana");
  const activeIndex = Math.max(
    0,
    tabs.findIndex((tab) => tab.value === requested),
  );
  const listRef = useRef<HTMLDivElement>(null);

  // En pantallas estrechas la activa puede quedar fuera de la vista.
  useEffect(() => {
    listRef.current?.children[activeIndex]?.scrollIntoView({block: "nearest", inline: "nearest"});
  }, [activeIndex]);

  return (
    <Tabs.Root
      value={tabs[activeIndex]?.value}
      onValueChange={(value) =>
        setSearchParams({pestana: String(value)}, {replace: true})
      }
      className="flex flex-col gap-6"
    >
      <div className="max-w-full overflow-x-auto">
        <Tabs.List ref={listRef} className="inline-flex w-max gap-1 rounded-lg bg-muted p-1">
          {tabs.map((tab) => (
            <Tabs.Tab
              key={tab.value}
              value={tab.value}
              className="rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring data-active:bg-background data-active:text-foreground data-active:shadow-sm"
            >
              {tab.label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </div>
      {tabs.map((tab) => (
        <Tabs.Panel key={tab.value} value={tab.value} className="outline-none">
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
