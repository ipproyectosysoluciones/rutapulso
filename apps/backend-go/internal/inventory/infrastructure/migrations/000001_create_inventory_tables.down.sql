-- Inventory Module Tables - Down Migration

DROP TRIGGER IF EXISTS update_inventory_purchase_orders_updated_at ON inventory_purchase_orders;
DROP TRIGGER IF EXISTS update_inventory_suppliers_updated_at ON inventory_suppliers;
DROP TRIGGER IF EXISTS update_inventory_stock_levels_updated_at ON inventory_stock_levels;
DROP TRIGGER IF EXISTS update_inventory_warehouses_updated_at ON inventory_warehouses;
DROP TRIGGER IF EXISTS update_inventory_parts_updated_at ON inventory_parts;

DROP TABLE IF EXISTS inventory_purchase_order_lines;
DROP TABLE IF EXISTS inventory_purchase_orders;
DROP TABLE IF EXISTS inventory_suppliers;
DROP TABLE IF EXISTS inventory_stock_movements;
DROP TABLE IF EXISTS inventory_stock_levels;
DROP TABLE IF EXISTS inventory_warehouses;
DROP TABLE IF EXISTS inventory_parts;