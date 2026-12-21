import { useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import {
  Badge,
  Button,
  Card,
  Dialog,
  EmptyState,
  Select,
  Skeleton,
  StatePanel,
  TextField,
  Truncate,
  toast,
  useDebounced,
} from "../../design-system";
import { can, type Item, type ItemStatus } from "../../contract";
import { useEffects, useMe } from "../../app/ports";
import { fieldErrorsOf, stateForError } from "../shared/errors";
import { itemQueries, useCreateItem, useRemoveItem, useStartExport } from "./queries";

const route = getRouteApi("/items");

const statusOptions = [
  { value: "", label: "Any status" },
  { value: "active", label: "Active" },
  { value: "paused", label: "Paused" },
  { value: "archived", label: "Archived" },
] as const;

export function ItemsListScreen() {
  const search = route.useSearch();
  const navigate = route.useNavigate();
  const [query, setQuery] = useState(search.q ?? "");
  const q = useDebounced(query);
  const filters = { q: q || undefined, status: search.status };
  const list = useInfiniteQuery(itemQueries.list(filters));
  const role = useMe().data?.role ?? null;
  const [adding, setAdding] = useState(false);

  const setStatus = (status: ItemStatus | "") =>
    navigate({ search: (prev) => ({ ...prev, status: status || undefined }) });
  const filtered = Boolean(filters.q || filters.status);
  const rows = list.data?.pages.flatMap((page) => page.items) ?? [];
  const total = list.data?.pages[0]?.total;

  return (
    <section className="screen">
      <header className="screen__header">
        <h1>Items {total === undefined ? null : <Badge>{total}</Badge>}</h1>
        <div className="screen__actions">
          {can(role, "items:export") ? <ExportButton /> : null}
          {can(role, "items:write") ? (
            <Button variant="primary" onClick={() => setAdding(true)}>
              Add item
            </Button>
          ) : null}
        </div>
      </header>

      <div className="screen__filters">
        <TextField label="Search" name="q" value={query} onChange={setQuery} />
        <Select label="Status" value={search.status ?? ""} options={statusOptions} onChange={setStatus} />
      </div>

      {list.isPending ? (
        <ul className="list" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <li key={index}>
              <Card>
                <Skeleton width="lg" />
                <Skeleton width="full" />
              </Card>
            </li>
          ))}
        </ul>
      ) : list.isError ? (
        <StatePanel kind={stateForError(list.error)} onRetry={() => list.refetch()} />
      ) : rows.length === 0 ? (
        filtered ? (
          <EmptyState
            title="No items match"
            body="Try another search or status."
            action={
              <Button
                onClick={() => {
                  setQuery("");
                  navigate({ search: {} });
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            title="No items yet"
            body="Items you add show up here."
            action={
              can(role, "items:write") ? (
                <Button variant="primary" onClick={() => setAdding(true)}>
                  Add your first item
                </Button>
              ) : undefined
            }
          />
        )
      ) : (
        <>
          <ul className="list">
            {rows.map((item) => (
              <li key={item.id}>
                <ItemRow item={item} canDelete={can(role, "items:delete")} />
              </li>
            ))}
          </ul>
          {list.hasNextPage ? (
            <Button onClick={() => list.fetchNextPage()} disabled={list.isFetchingNextPage}>
              {list.isFetchingNextPage ? "Loading…" : "Load more"}
            </Button>
          ) : null}
        </>
      )}

      <AddItemDialog open={adding} onClose={() => setAdding(false)} />
    </section>
  );
}

function ItemRow(props: { item: Item; canDelete: boolean }) {
  const remove = useRemoveItem();
  return (
    <Card>
      <Link to="/items/$itemId" params={{ itemId: props.item.id }}>
        <Truncate>{props.item.name}</Truncate>
      </Link>
      <Truncate mono>{props.item.source}</Truncate>
      <span>{props.item.ownerName}</span>
      <Badge tone={props.item.status === "paused" ? "warning" : "neutral"}>{props.item.status}</Badge>
      {props.canDelete ? (
        <Button
          variant="danger"
          disabled={remove.isPending}
          onClick={() => remove.mutate(props.item)}
        >
          Delete
        </Button>
      ) : null}
    </Card>
  );
}

function AddItemDialog(props: { open: boolean; onClose: () => void }) {
  const create = useCreateItem();
  const [name, setName] = useState("");
  const [source, setSource] = useState("");
  const errors = fieldErrorsOf(create.error);
  const close = () => {
    create.reset();
    setName("");
    setSource("");
    props.onClose();
  };
  return (
    <Dialog title="Add item" open={props.open} onClose={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate(
            { name, source },
            {
              onSuccess: (item) => {
                toast(`Added "${item.name}"`);
                close();
              },
            },
          );
        }}
      >
        <TextField label="Name" name="name" value={name} onChange={setName} errors={errors.name} />
        <TextField label="Source" name="source" value={source} onChange={setSource} errors={errors.source} />
        {create.isError && Object.keys(errors).length === 0 ? (
          <StatePanel kind={stateForError(create.error)} />
        ) : null}
        <Button onClick={close}>Cancel</Button>
        <Button type="submit" variant="primary" disabled={create.isPending}>
          {create.isPending ? "Adding…" : "Add"}
        </Button>
      </form>
    </Dialog>
  );
}

function ExportButton() {
  const start = useStartExport();
  const effects = useEffects();
  const jobId = start.data?.id;
  const job = useQuery({ ...itemQueries.exportJob(jobId ?? ""), enabled: Boolean(jobId) });

  if (job.data?.status === "done" && job.data.downloadUrl) {
    const url = job.data.downloadUrl;
    return <Button onClick={() => effects.download(url, "items.csv")}>Download export</Button>;
  }
  if (jobId) {
    const percent = Math.round((job.data?.progress ?? 0) * 100);
    return <Button disabled>{`Exporting… ${percent}%`}</Button>;
  }
  return (
    <Button onClick={() => start.mutate()} disabled={start.isPending}>
      Export CSV
    </Button>
  );
}
