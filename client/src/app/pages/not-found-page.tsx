import { Link } from "react-router-dom"

import { Container } from "@/components/shared/container"
import { Button } from "@/components/ui/button"
import { routes } from "@/config/routes"

export function NotFoundPage() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center gap-6 py-20 text-center">
      <p className="text-caption font-semibold tracking-widest text-muted-foreground uppercase">
        Error 404
      </p>
      <h1 className="text-display text-foreground">Page not found</h1>
      <p className="max-w-md text-body text-muted-foreground">
        The page you are looking for does not exist or may have moved.
      </p>
      <Button asChild size="lg">
        <Link to={routes.home}>Back to home</Link>
      </Button>
    </Container>
  )
}
