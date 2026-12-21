import { contract, type Transport } from "../../contract";
import { handle } from "../respond";
import { HttpResponse } from "msw";

export const meHandlers = (transport: Transport) => [
  handle(transport, contract.me.get, ({ user }) => user ?? new HttpResponse(null, { status: 401 })),
];
