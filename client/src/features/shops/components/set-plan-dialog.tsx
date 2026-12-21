import { zodResolver } from "@hookform/resolvers/zod"
import { useEffect } from "react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"
import { CalendarDays } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { getErrorMessage } from "@/lib/http"

import { useSetShopPlan } from "../hooks/use-shops"
import {
  shopPlanSchema,
  type ShopItem,
  type ShopPlanValues,
  PLAN_LABELS,
} from "../model/shop"

interface SetPlanDialogProps {
  open: boolean
  shop: ShopItem | null
  onOpenChange: (open: boolean) => void
}

const PLAN_OPTIONS: Array<{
  value: ShopPlanValues["plan"]
  label: string
  description: string
  duration: string
}> = [
  {
    value: "trial",
    label: "7-Day Trial",
    description: "Free trial period",
    duration: "7 days",
  },
  {
    value: "monthly",
    label: "Monthly",
    description: "Billed monthly",
    duration: "30 days",
  },
  {
    value: "six-months",
    label: "6 Months",
    description: "Semi-annual plan",
    duration: "180 days",
  },
  {
    value: "one-year",
    label: "1 Year",
    description: "Annual plan with best value",
    duration: "365 days",
  },
  {
    value: "lifetime",
    label: "Lifetime",
    description: "One-time payment, never expires",
    duration: "Forever",
  },
]

export function SetPlanDialog({ open, shop, onOpenChange }: SetPlanDialogProps) {
  const setShopPlan = useSetShopPlan()

  const form = useForm<ShopPlanValues>({
    resolver: zodResolver(shopPlanSchema),
    defaultValues: { plan: shop?.plan ?? "trial" },
  })

  useEffect(() => {
    if (!open) return
    form.reset({ plan: shop?.plan ?? "trial" })
    form.clearErrors()
  }, [form, open, shop])

  async function onSubmit(values: ShopPlanValues) {
    if (!shop) return
    try {
      const saved = await setShopPlan.mutateAsync({ id: shop.id, plan: values.plan })
      toast.success("Plan updated", {
        description: `${saved.name} is now on the ${PLAN_LABELS[values.plan]} plan.`,
      })
      onOpenChange(false)
    } catch (error) {
      toast.error("Could not update plan", { description: getErrorMessage(error) })
    }
  }

  const selectedPlan = form.watch("plan")

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set Plan</DialogTitle>
          <DialogDescription>
            {shop
              ? `Choose a subscription plan for ${shop.name}.`
              : "Choose a subscription plan."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-2">
            {PLAN_OPTIONS.map((option) => {
              const isSelected = selectedPlan === option.value
              return (
                <label
                  key={option.value}
                  className={`flex cursor-pointer items-center justify-between rounded-control border p-3.5 transition-colors ${
                    isSelected
                      ? "border-primary bg-primary-subtle"
                      : "border-border hover:bg-muted/40"
                  }`}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    value={option.value}
                    {...form.register("plan")}
                  />
                  <div className="flex items-center gap-3">
                    <CalendarDays
                      className={`size-4 shrink-0 ${isSelected ? "text-primary" : "text-muted-foreground"}`}
                      aria-hidden
                    />
                    <div>
                      <p
                        className={`text-body-medium ${isSelected ? "text-primary" : "text-foreground"}`}
                      >
                        {option.label}
                      </p>
                      <p className="mt-0.5 text-caption text-muted-foreground">
                        {option.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-caption-medium ${isSelected ? "text-primary" : "text-subtle-foreground"}`}
                  >
                    {option.duration}
                  </span>
                </label>
              )
            })}
          </div>

          <DialogFooter className="mt-2">
            <DialogClose asChild>
              <Button
                type="button"
                variant="secondary"
                disabled={setShopPlan.isPending}
              >
                Cancel
              </Button>
            </DialogClose>
            <Button
              type="submit"
              variant="primary"
              disabled={setShopPlan.isPending}
            >
              {setShopPlan.isPending ? "Saving…" : "Set Plan"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
