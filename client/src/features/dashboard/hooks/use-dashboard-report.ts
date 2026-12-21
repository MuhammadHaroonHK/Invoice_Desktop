import { keepPreviousData, useQuery } from "@tanstack/react-query"

import { fetchDashboard } from "../api/dashboard.api"

export function useDashboardReport(search: string) {
  return useQuery({
    queryKey: ["dashboard", search],
    queryFn: () => fetchDashboard(search),
    placeholderData: keepPreviousData,
  })
}
