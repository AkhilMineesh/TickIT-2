"use client";

import * as React from "react";
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import {
  IconChevronLeft,
  IconChevronRight,
  IconChevronsLeft,
  IconChevronsRight,
  IconCircleCheckFilled,
  IconLoader,
} from "@tabler/icons-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const getStatusBadge = (status) => {
  const statusLower = status?.toLowerCase() || "";
  if (statusLower.includes("solved") || statusLower.includes("closed")) {
    return (
      <Badge
        variant="outline"
        className="text-green-600 border-green-200 bg-green-50 whitespace-nowrap"
      >
        <IconCircleCheckFilled className="fill-green-500 size-3 mr-1" />
        {status}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="text-muted-foreground whitespace-nowrap"
    >
      <IconLoader className="size-3 mr-1 animate-spin" />
      {status}
    </Badge>
  );
};

const getPriorityBadge = (priority) => {
  const priorityLower = priority?.toLowerCase() || "";
  if (priorityLower.includes("very high") || priorityLower.includes("high")) {
    return (
      <Badge
        variant="outline"
        className="text-red-600 border-red-200 bg-red-50 whitespace-nowrap"
      >
        {priority}
      </Badge>
    );
  }
  if (priorityLower.includes("medium")) {
    return (
      <Badge
        variant="outline"
        className="text-yellow-600 border-yellow-200 bg-yellow-50 whitespace-nowrap"
      >
        {priority}
      </Badge>
    );
  }
  return (
    <Badge
      variant="outline"
      className="text-muted-foreground whitespace-nowrap"
    >
      {priority}
    </Badge>
  );
};

export function TicketDetailsTable({ tickets = [], onTicketClick }) {
  const [sorting, setSorting] = React.useState([]);
  const [columnFilters, setColumnFilters] = React.useState([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });

  // Group tickets by status for tabs
  const ticketsByStatus = React.useMemo(() => {
    const groups = {
      all: tickets,
      new: tickets.filter((t) => t.status_label === "New"),
      processing: tickets.filter(
        (t) =>
          t.status_label === "Processing (assigned)" ||
          t.status_label === "Processing (planned)"
      ),
      pending: tickets.filter((t) => t.status_label === "Pending"),
      resolved: tickets.filter(
        (t) => t.status_label === "Solved" || t.status_label === "Closed"
      ),
    };
    return groups;
  }, [tickets]);

  const [activeTab, setActiveTab] = React.useState("all");

  const columns = React.useMemo(
    () => [
      {
        accessorKey: "id",
        header: () => <div className="text-right pr-4">#</div>,
        cell: ({ row }) => (
          <div
            className="font-medium py-2 text-right pr-4"
            style={{ minWidth: "60px", maxWidth: "80px" }}
          >
            #{row.original.id}
          </div>
        ),
      },
      {
        accessorKey: "name",
        header: "Title",
        cell: ({ row }) => (
          <div
            className="py-2"
            style={{ minWidth: "200px", maxWidth: "400px" }}
          >
            <div className="font-medium truncate mb-1">
              {row.original.name || "Untitled"}
            </div>
            {row.original.content && (
              <div className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                {row.original.content}
              </div>
            )}
          </div>
        ),
      },
      {
        accessorKey: "itilcategory_label",
        header: "Section Type",
        cell: ({ row }) => (
          <div
            className="py-2"
            style={{ minWidth: "120px", maxWidth: "180px" }}
          >
            <Badge
              variant="outline"
              className="text-muted-foreground px-2 py-1 text-xs truncate block"
            >
              {row.original.itilcategory_label || "Uncategorized"}
            </Badge>
          </div>
        ),
      },
      {
        accessorKey: "status_label",
        header: "Status",
        cell: ({ row }) => (
          <div
            className="py-2"
            style={{ minWidth: "130px", maxWidth: "180px" }}
          >
            {getStatusBadge(row.original.status_label)}
          </div>
        ),
      },
      {
        accessorKey: "priority_label",
        header: "Priority",
        cell: ({ row }) => (
          <div className="py-2" style={{ minWidth: "90px", maxWidth: "130px" }}>
            {getPriorityBadge(row.original.priority_label)}
          </div>
        ),
      },
      {
        accessorKey: "users",
        header: "Requester",
        cell: ({ row }) => (
          <div
            className="py-2 text-sm truncate"
            style={{ minWidth: "100px", maxWidth: "150px" }}
          >
            {row.original.users?.full_name ||
              row.original.users?.email ||
              "Unknown"}
          </div>
        ),
      },
    ],
    [onTicketClick]
  );

  const currentTickets = ticketsByStatus[activeTab] || [];

  const table = useReactTable({
    data: currentTickets,
    columns,
    state: {
      sorting,
      columnFilters,
      pagination,
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <div className="flex items-center justify-between">
          <TabsList>
            <TabsTrigger value="all">
              All ({ticketsByStatus.all.length})
            </TabsTrigger>
            <TabsTrigger value="new">
              New ({ticketsByStatus.new.length})
            </TabsTrigger>
            <TabsTrigger value="processing">
              Processing ({ticketsByStatus.processing.length})
            </TabsTrigger>
            <TabsTrigger value="pending">
              Pending ({ticketsByStatus.pending.length})
            </TabsTrigger>
            <TabsTrigger value="resolved">
              Resolved ({ticketsByStatus.resolved.length})
            </TabsTrigger>
          </TabsList>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              Customize Columns
            </Button>
            <Button variant="outline" size="sm">
              + Add Section
            </Button>
          </div>
        </div>

        <TabsContent value={activeTab} className="space-y-4">
          <div className="rounded-md border w-full overflow-hidden">
            <div className="overflow-x-auto max-w-full">
              <Table className="w-full" style={{ tableLayout: "auto" }}>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead key={header.id}>
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && "selected"}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => onTicketClick?.(row.original)}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="px-4">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={columns.length}
                        className="h-24 text-center"
                      >
                        No tickets found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-sm text-muted-foreground">
              {table.getFilteredRowModel().rows.length} ticket(s) total
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(0)}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronsLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.previousPage()}
                disabled={!table.getCanPreviousPage()}
              >
                <IconChevronLeft className="size-4" />
              </Button>
              <div className="text-sm">
                Page {table.getState().pagination.pageIndex + 1} of{" "}
                {table.getPageCount()}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.nextPage()}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronRight className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                disabled={!table.getCanNextPage()}
              >
                <IconChevronsRight className="size-4" />
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
