import { useQuery } from "@tanstack/react-query";
import { Link, getRouteApi } from "@tanstack/react-router";
import { Badge, Button, Card, Skeleton, StatePanel, Truncate, toast } from "../../design-system";
import { useEffects } from "../../app/ports";
import { stateForError } from "../shared/errors";
import { itemQueries } from "./queries";

const route = getRouteApi("/items/$itemId");

export function ItemDetailScreen() {
  const { itemId } = route.useParams();
  const item = useQuery(itemQueries.detail(itemId));
  const effects = useEffects();

  if (item.isError) {
    return <StatePanel kind={stateForError(item.error)} onRetry={() => item.refetch()} />;
  }
  const data = item.data;
  return (
    <section className="screen">
      <Link to="/items">Back to items</Link>
      <h1>{data ? <Truncate>{data.name}</Truncate> : <Skeleton width="lg" />}</h1>
      <Card>
        <dl>
          <dt>Status</dt>
          <dd>{data ? <Badge>{data.status}</Badge> : <Skeleton width="sm" />}</dd>
          <dt>Source</dt>
          <dd>{data ? <Truncate mono>{data.source}</Truncate> : <Skeleton width="full" />}</dd>
          <dt>Owner</dt>
          <dd>{data ? data.ownerName : <Skeleton width="md" />}</dd>
        </dl>
        <Button
          disabled={!data}
          onClick={async () => {
            if (!data) return;
            await effects.copy(data.source, "source");
            toast("Source copied");
          }}
        >
          Copy source
        </Button>
      </Card>
    </section>
  );
}
