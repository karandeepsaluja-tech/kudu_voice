from __future__ import annotations

import logging
import secrets
import string
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from typing import Annotated, Literal

from pydantic import BaseModel, Field

logger = logging.getLogger("drive-thru.order")


def order_uid() -> str:
    alphabet = string.ascii_uppercase + string.digits  # b36
    return "O_" + "".join(secrets.choice(alphabet) for _ in range(6))


class OrderedDish(BaseModel):
    type: Literal["dish"] = "dish"
    order_id: str = Field(default_factory=order_uid)
    dish_id: str
    name: str
    price: float
    quantity: int = 1


OrderedItem = OrderedDish


@dataclass
class OrderState:
    items: dict[str, OrderedItem]
    # Optional async hook fired after every add/remove. The agent
    # wires this up to push the current cart to the playground UI;
    # exceptions inside the hook never block the order mutation.
    on_change: Callable[[], Awaitable[None]] | None = field(default=None)

    async def _fire(self) -> None:
        if self.on_change is None:
            return
        try:
            await self.on_change()
        except Exception:
            logger.exception("OrderState.on_change failed")

    async def add(self, item: OrderedItem) -> None:
        # Merge by dish, not by line: ordering the same drink twice should read as
        # "2 x Apple Juice" on one ticket line, not two identical rows. The existing
        # line keeps its original order_id so anything already holding that id (the
        # model, a pending removal) stays valid. This also collapses duplicates that
        # arrive inside a single batched order_dish call.
        for existing in self.items.values():
            if existing.dish_id == item.dish_id:
                existing.quantity += item.quantity
                await self._fire()
                return
        self.items[item.order_id] = item
        await self._fire()

    async def clear(self) -> None:
        """Empty the whole order and fire the change hook once, so the receipt clears.

        Used when the guest switches service: dine-in, pickup and delivery have
        different menus AND different prices, so carrying a basket across is a
        mispricing waiting to happen.
        """
        self.items.clear()
        await self._fire()

    async def remove(self, order_id: str) -> OrderedItem:
        removed = self.items.pop(order_id)
        await self._fire()
        return removed

    async def reduce(self, order_id: str, quantity: int) -> OrderedItem:
        """Take `quantity` off a line, dropping the line entirely when it hits zero.

        Callers validate first: a quantity larger than the line holds is an error,
        not a silent clamp, so it should never reach here.
        """
        item = self.items[order_id]
        if quantity >= item.quantity:
            return await self.remove(order_id)
        item.quantity -= quantity
        await self._fire()
        return item

    def get(self, order_id: str) -> OrderedItem | None:
        return self.items[order_id]

    def total(self) -> float:
        """Exact order total in SAR, computed in code -- never by the LLM."""
        return sum(item.price * item.quantity for item in self.items.values())