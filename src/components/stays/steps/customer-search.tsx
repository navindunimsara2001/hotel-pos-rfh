import * as React from "react"
import { useDebouncedCallback } from "@tanstack/react-pacer"
import { actions } from "astro:actions"
import { toast } from "sonner"
import { Button } from "@components/ui/button"
import { Input } from "@components/ui/input"
import { Plus } from "lucide-react"
import type { CustomerDocument } from "@models/customer.model"

interface CustomerSearchStepProps {
  query: string
  setQuery: (value: string) => void
  results: CustomerDocument[]
  setResults: (results: CustomerDocument[]) => void
  onCreateNew: () => void
  onPickCustomer: (customer: CustomerDocument) => void
}

export function CustomerSearchStep({
  query,
  setQuery,
  results,
  setResults,
  onCreateNew,
  onPickCustomer,
}: CustomerSearchStepProps) {
  const debouncedSearch = useDebouncedCallback(
    async (searchQuery: string) => {
      if (!searchQuery.trim()) {
        setResults([])
        return
      }

      const result = await actions.getCustomers({
        page: 1,
        limit: 10,
        search: searchQuery.trim(),
      })

      if (result.error) {
        toast.error(result.error.message ?? "Customer search failed")
        return
      }
      setResults(result.data?.data ?? [])
    },
    { wait: 250 },
  )

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value
    setQuery(value)
    debouncedSearch(value)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2">
        <Input
          value={query}
          onChange={handleInputChange}
          placeholder="Search customers..."
          className="flex-1"
        />
        <Button type="button" variant="outline" onClick={onCreateNew}>
          <Plus className="mr-2 h-4 w-4" /> Create new customer
        </Button>
      </div>

      {results.length > 0 && (
        <section>
          <h3 className="text-xs font-medium mb-3">Matching customers</h3>
          <div className="space-y-2">
            {results.map((c) => (
              <div
                key={c._id.toString()}
                className="flex items-center justify-between p-3 rounded-md border border-input bg-muted/50"
              >
                <div>
                  <p className="font-medium">{c.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.phone} · {c.email}
                  </p>
                </div>
                <Button size="sm" onClick={() => onPickCustomer(c)}>
                  Select
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {query.trim() && results.length === 0 && (
        <p className="text-sm text-muted-foreground">No customers found</p>
      )}
    </div>
  )
}
