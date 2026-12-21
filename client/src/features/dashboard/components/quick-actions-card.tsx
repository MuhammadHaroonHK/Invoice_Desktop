import { Plus } from "lucide-react"
import { useNavigate } from "react-router-dom"

import { Button } from "@/components/ui/button"
import { routes } from "@/config/routes"

/**
 * Figma quick-action panel. The secondary actions currently route to the
 * invoice-history placeholder; they will open the real payment and catalog
 * flows as those screens are built.
 */
export function QuickActionsCard() {
  const navigate = useNavigate()

  return (
    <section className="surface-card px-5 py-5 sm:px-6">
      <h2 className="text-h3 text-foreground">Quick actions</h2>

      <div className="mt-3 flex flex-col gap-3">
        <Button
          className="w-full"
          leftIcon={Plus}
          onClick={() => navigate(routes.newInvoice)}
        >
          New Invoice
        </Button>

        <Button
          variant="secondary"
          className="w-full"
          onClick={() => navigate(routes.invoiceHistory)}
        >
          Record Payment
        </Button>

        <Button
          variant="secondary"
          className="w-full"
          leftIcon={Plus}
          onClick={() => navigate(routes.services)}
        >
          Add Service / Item
        </Button>
      </div>
    </section>
  )
}
