// A lab screen: converging on real design system components with sketch data.
import { Badge, Card } from "../../design-system";
import { boardCards, type BoardCard } from "./items-board.sketch";

const columns: BoardCard["column"][] = ["todo", "doing", "done"];

export function ItemsBoardLab() {
  return (
    <section className="screen">
      <h1>
        Items board <Badge tone="warning">sketch</Badge>
      </h1>
      <div className="lab-columns">
        {columns.map((column) => (
          <div key={column}>
            <h2>{column}</h2>
            {boardCards
              .filter((card) => card.column === column)
              .sort((a, b) => b.heat - a.heat) // magic sort: not in the contract
              .map((card) => (
                <Card key={card.id}>
                  {card.title} <Badge>{card.assigneeInitials}</Badge>
                </Card>
              ))}
          </div>
        ))}
      </div>
    </section>
  );
}
