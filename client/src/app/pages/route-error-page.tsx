import {
  isRouteErrorResponse,
  Link,
  useRouteError,
} from "react-router-dom"

import { Container } from "@/components/shared/container"
import { Button } from "@/components/ui/button"
import { routes } from "@/config/routes"

export function RouteErrorPage() {
  const error = useRouteError()

  const title = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : "Something went wrong"

  const message =
    isRouteErrorResponse(error) && error.data
      ? String(error.data)
      : "An unexpected error occurred while loading this page. Please try again."

  return (
    <Container className="flex min-h-dvh flex-col items-center justify-center gap-6 py-20 text-center">
      <p className="text-caption font-semibold tracking-widest text-muted-foreground uppercase">
        Unexpected error
      </p>
      <h1 className="text-display text-foreground">{title}</h1>
      <p className="max-w-md text-body text-muted-foreground">{message}</p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button size="lg" onClick={() => window.location.reload()}>
          Reload page
        </Button>
        <Button asChild size="lg" variant="secondary">
          <Link to={routes.home}>Go home</Link>
        </Button>
      </div>
    </Container>
  )
}
