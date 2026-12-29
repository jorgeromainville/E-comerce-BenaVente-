import { orderStatusLabel, orderStatusTone } from '../../logic/order.ts';
import { Badge, type BadgeTone } from '../ui/Badge';

interface OrderStatusBadgeProps {
  status: string;
  className?: string;
}

/** Insignia de estado de pedido con el tono de marca correspondiente. */
export function OrderStatusBadge({ status, className = '' }: OrderStatusBadgeProps) {
  return (
    <Badge tone={orderStatusTone(status) as BadgeTone} className={className}>
      {orderStatusLabel(status)}
    </Badge>
  );
}
