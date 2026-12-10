import { QueryClient } from '@tanstack/vue-query'
import { AppError } from '@/services/api/errors'

// One cache for server state. It is cleared on logout and on organization switch so no tenant
// data from a previous session or organization can be rendered.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      // retry transient failures only; auth/permission/validation errors will not change on retry
      retry: (count, error) =>
        count < 2 && (!(error instanceof AppError) || error.code === 'NETWORK_ERROR' || error.code === 'INTERNAL_ERROR'),
    },
  },
})
