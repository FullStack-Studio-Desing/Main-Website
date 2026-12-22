import { Check, Minus } from "@phosphor-icons/react/dist/ssr";
import { DisplayHeading } from "@/components/brand/DisplayHeading";
import { pricingCompare as copy } from "@/data/pricing-page";
import { plans } from "@/data/site-copy";
import { cn } from "@/lib/utils";

/**
 * Rows come from the plan features. Plans build on each other ("Everything in
 * Starter"), so a feature is included from the plan that lists it upwards.
 */
const rows = plans.flatMap((plan, tier) =>
  plan.features
    .filter((feature) => !feature.startsWith("Everything in"))
    .map((feature) => ({ feature, tier })),
);

export function PlanCompare() {
  return (
    <section className="bg-paper py-20 lg:py-28">
      <div className="mx-auto max-w-[1080px] px-4 sm:px-10">
        <DisplayHeading emphasis={copy.emphasis} className="px-2 text-center text-[40px] sm:text-[56px] lg:text-[72px]">
          {copy.headline}
        </DisplayHeading>
        <div className="mt-10 rounded-[28px] bg-white px-4 pb-3 pt-2 sm:px-8 lg:mt-14">
          <table className="w-full table-fixed border-collapse text-left">
            <caption className="sr-only">Features included in each monthly plan</caption>
            <thead>
              <tr className="border-b border-rule">
                <th scope="col" className="w-[43%] sm:w-1/2">
                  <span className="sr-only">Feature</span>
                </th>
                {plans.map((plan) => (
                  <th key={plan.id} scope="col" className="py-5 text-center align-bottom">
                    <span className="block text-sm font-semibold text-ink sm:text-lg">{plan.name}</span>
                    <span className="mt-0.5 block text-[13px] font-medium text-body sm:text-base">{plan.price}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(({ feature, tier }) => (
                <tr key={feature} className="border-b border-rule last:border-0">
                  <th scope="row" className="py-4 pr-3 text-[15px] font-medium leading-snug text-ink sm:text-lg">
                    {feature}
                  </th>
                  {plans.map((plan, i) => {
                    const included = i >= tier;
                    return (
                      <td key={plan.id} className="py-4 text-center">
                        <span
                          className={cn(
                            "inline-flex h-7 w-7 items-center justify-center rounded-full align-middle",
                            included ? "bg-neon text-ink" : "text-soft",
                          )}
                        >
                          {included ? (
                            <Check size={15} weight="bold" aria-hidden />
                          ) : (
                            <Minus size={15} weight="bold" aria-hidden />
                          )}
                          <span className="sr-only">{included ? "Included" : "Not included"}</span>
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
