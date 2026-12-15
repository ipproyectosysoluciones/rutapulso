-- Inventory Module Tables
-- Created: 2025-12-14

-- Parts catalog
CREATE TABLE inventory_parts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    part_number VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL DEFAULT 'consumable',
    status VARCHAR(50) NOT NULL DEFAULT 'active',
    unit_of_measure VARCHAR(20) NOT NULL,
    unit_cost NUMERIC(18,6) NOT NULL DEFAULT 0,
    standard_cost NUMERIC(18,6) NOT NULL DEFAULT 0,
    list_price NUMERIC(18,6) NOT NULL DEFAULT 0,
    weight NUMERIC(12,4),
    length NUMERIC(12,4),
    width NUMERIC(12,4),
    height NUMERIC(12,4),
    dimension_unit VARCHAR(10) DEFAULT 'mm',
    min_order_qty NUMERIC(18,6) NOT NULL DEFAULT 1,
    max_order_qty NUMERIC(18,6) NOT NULL DEFAULT 999999,
    reorder_point NUMERIC(18,6) NOT NULL DEFAULT 10,
    reorder_qty NUMERIC(18,6) NOT NULL DEFAULT 50,
    lead_time_days INT NOT NULL DEFAULT 7,
    shelf_life_days INT,
    hazmat_class VARCHAR(50),
    cross_references JSONB NOT NULL DEFAULT '[]'::jsonb,
    compatible_vehicles JSONB NOT NULL DEFAULT '[]'::jsonb,
    attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(255) NOT NULL,
    updated_by VARCHAR(255) NOT NULL,
    
    UNIQUE(tenant_id, part_number)
);

CREATE INDEX idx_inventory_parts_tenant ON inventory_parts(tenant_id);
CREATE INDEX idx_inventory_parts_number ON inventory_parts(tenant_id, part_number);
CREATE INDEX idx_inventory_parts_category ON inventory_parts(tenant_id, category);
CREATE INDEX idx_inventory_parts_status ON inventory_parts(tenant_id, status);
CREATE INDEX idx_inventory_parts_search ON inventory_parts USING GIN (
    to_tsvector('simple', coalesce(name, '') || ' ' || coalesce(description, '') || ' ' || coalesce(part_number, ''))
);

-- Warehouses
CREATE TABLE inventory_warehouses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    code VARCHAR(20) NOT NULL,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    street VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100),
    contact_name VARCHAR(255),
    contact_phone VARCHAR(50),
    contact_email VARCHAR(255),
    is_default BOOLEAN NOT NULL DEFAULT FALSE,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    timezone VARCHAR(50) NOT NULL DEFAULT 'UTC',
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(255) NOT NULL,
    updated_by VARCHAR(255) NOT NULL,
    
    UNIQUE(tenant_id, code)
);

CREATE INDEX idx_inventory_warehouses_tenant ON inventory_warehouses(tenant_id);
CREATE INDEX idx_inventory_warehouses_default ON inventory_warehouses(tenant_id, is_default) WHERE is_default = TRUE;

-- Stock levels
CREATE TABLE inventory_stock_levels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    part_id UUID NOT NULL,
    warehouse_id UUID NOT NULL,
    location_code VARCHAR(20) NOT NULL DEFAULT 'DEFAULT',
    quantity_on_hand NUMERIC(18,6) NOT NULL DEFAULT 0,
    quantity_reserved NUMERIC(18,6) NOT NULL DEFAULT 0,
    min_level NUMERIC(18,6) NOT NULL DEFAULT 0,
    max_level NUMERIC(18,6) NOT NULL DEFAULT 0,
    last_counted_at TIMESTAMPTZ,
    last_movement_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    UNIQUE(tenant_id, part_id, warehouse_id, location_code),
    FOREIGN KEY (part_id) REFERENCES inventory_parts(id) ON DELETE CASCADE,
    FOREIGN KEY (warehouse_id) REFERENCES inventory_warehouses(id) ON DELETE CASCADE
);

CREATE INDEX idx_inventory_stock_levels_tenant ON inventory_stock_levels(tenant_id);
CREATE INDEX idx_inventory_stock_levels_part ON inventory_stock_levels(tenant_id, part_id);
CREATE INDEX idx_inventory_stock_levels_warehouse ON inventory_stock_levels(tenant_id, warehouse_id);
CREATE INDEX idx_inventory_stock_levels_low_stock ON inventory_stock_levels(tenant_id, warehouse_id) 
    WHERE quantity_on_hand < min_level AND min_level > 0;

-- Stock movements
CREATE TABLE inventory_stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    part_id UUID NOT NULL,
    warehouse_id UUID NOT NULL,
    from_warehouse_id UUID,
    to_warehouse_id UUID,
    location_code VARCHAR(20) NOT NULL DEFAULT 'DEFAULT',
    movement_type VARCHAR(50) NOT NULL,
    quantity NUMERIC(18,6) NOT NULL,
    unit_cost NUMERIC(18,6) NOT NULL DEFAULT 0,
    reference_type VARCHAR(50),
    reference_id UUID,
    reference_number VARCHAR(100),
    batch_number VARCHAR(100),
    serial_number VARCHAR(100),
    expiry_date TIMESTAMPTZ,
    notes TEXT,
    performed_by VARCHAR(255) NOT NULL,
    approved_by VARCHAR(255),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    
    FOREIGN KEY (part_id) REFERENCES inventory_parts(id) ON DELETE RESTRICT,
    FOREIGN KEY (warehouse_id) REFERENCES inventory_warehouses(id) ON DELETE RESTRICT,
    FOREIGN KEY (from_warehouse_id) REFERENCES inventory_warehouses(id) ON DELETE SET NULL,
    FOREIGN KEY (to_warehouse_id) REFERENCES inventory_warehouses(id) ON DELETE SET NULL
);

CREATE INDEX idx_inventory_movements_tenant ON inventory_stock_movements(tenant_id);
CREATE INDEX idx_inventory_movements_part ON inventory_stock_movements(tenant_id, part_id, created_at DESC);
CREATE INDEX idx_inventory_movements_warehouse ON inventory_stock_movements(tenant_id, warehouse_id, created_at DESC);
CREATE INDEX idx_inventory_movements_type ON inventory_stock_movements(tenant_id, movement_type);
CREATE INDEX idx_inventory_movements_reference ON inventory_stock_movements(tenant_id, reference_type, reference_id);
CREATE INDEX idx_inventory_movements_date ON inventory_stock_movements(tenant_id, created_at DESC);

-- Suppliers
CREATE TABLE inventory_suppliers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    legal_name VARCHAR(255),
    tax_id VARCHAR(50),
    street VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100),
    contact_name VARCHAR(255),
    contact_phone VARCHAR(50),
    contact_email VARCHAR(255),
    payment_terms VARCHAR(50) NOT NULL DEFAULT 'Net 30',
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    lead_time_days INT NOT NULL DEFAULT 7,
    min_order_amount NUMERIC(18,6) NOT NULL DEFAULT 0,
    rating NUMERIC(3,2) NOT NULL DEFAULT 3.00,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    is_preferred BOOLEAN NOT NULL DEFAULT FALSE,
    certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(255) NOT NULL,
    updated_by VARCHAR(255) NOT NULL,
    
    UNIQUE(tenant_id, code)
);

CREATE INDEX idx_inventory_suppliers_tenant ON inventory_suppliers(tenant_id);
CREATE INDEX idx_inventory_suppliers_active ON inventory_suppliers(tenant_id, is_active);

-- Purchase orders
CREATE TABLE inventory_purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id VARCHAR(255) NOT NULL,
    supplier_id UUID NOT NULL,
    supplier_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL DEFAULT 'draft',
    order_number VARCHAR(100) NOT NULL,
    order_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    expected_date TIMESTAMPTZ,
    currency VARCHAR(3) NOT NULL DEFAULT 'USD',
    exchange_rate NUMERIC(18,8) NOT NULL DEFAULT 1,
    sub_total NUMERIC(18,6) NOT NULL DEFAULT 0,
    tax_total NUMERIC(18,6) NOT NULL DEFAULT 0,
    discount_total NUMERIC(18,6) NOT NULL DEFAULT 0,
    grand_total NUMERIC(18,6) NOT NULL DEFAULT 0,
    terms TEXT,
    notes TEXT,
    requested_by VARCHAR(255) NOT NULL,
    approved_by VARCHAR(255),
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_by VARCHAR(255) NOT NULL,
    updated_by VARCHAR(255) NOT NULL,
    
    UNIQUE(tenant_id, order_number),
    FOREIGN KEY (supplier_id) REFERENCES inventory_suppliers(id) ON DELETE RESTRICT
);

CREATE INDEX idx_inventory_purchase_orders_tenant ON inventory_purchase_orders(tenant_id);
CREATE INDEX idx_inventory_purchase_orders_supplier ON inventory_purchase_orders(tenant_id, supplier_id, order_date DESC);
CREATE INDEX idx_inventory_purchase_orders_status ON inventory_purchase_orders(tenant_id, status);
CREATE INDEX idx_inventory_purchase_orders_date ON inventory_purchase_orders(tenant_id, order_date DESC);
CREATE INDEX idx_inventory_purchase_orders_expected ON inventory_purchase_orders(tenant_id, expected_date) WHERE status IN ('ordered', 'partially_received');

-- Purchase order lines
CREATE TABLE inventory_purchase_order_lines (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    purchase_order_id UUID NOT NULL,
    part_id UUID NOT NULL,
    supplier_part_number VARCHAR(100),
    description TEXT,
    quantity_ordered NUMERIC(18,6) NOT NULL,
    quantity_received NUMERIC(18,6) NOT NULL DEFAULT 0,
    quantity_invoiced NUMERIC(18,6) NOT NULL DEFAULT 0,
    unit_cost NUMERIC(18,6) NOT NULL,
    total_cost NUMERIC(18,6) NOT NULL,
    tax_rate NUMERIC(5,4) NOT NULL DEFAULT 0,
    tax_amount NUMERIC(18,6) NOT NULL DEFAULT 0,
    expected_date TIMESTAMPTZ,
    received_date TIMESTAMPTZ,
    warehouse_id UUID NOT NULL,
    location_code VARCHAR(20) NOT NULL DEFAULT 'DEFAULT',
    notes TEXT,
    
    FOREIGN KEY (purchase_order_id) REFERENCES inventory_purchase_orders(id) ON DELETE CASCADE,
    FOREIGN KEY (part_id) REFERENCES inventory_parts(id) ON DELETE RESTRICT,
    FOREIGN KEY (warehouse_id) REFERENCES inventory_warehouses(id) ON DELETE RESTRICT
);

CREATE INDEX idx_inventory_po_lines_po ON inventory_purchase_order_lines(purchase_order_id);
CREATE INDEX idx_inventory_po_lines_part ON inventory_purchase_order_lines(part_id);

-- Trigger para updated_at
CREATE TRIGGER update_inventory_parts_updated_at
    BEFORE UPDATE ON inventory_parts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_warehouses_updated_at
    BEFORE UPDATE ON inventory_warehouses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_stock_levels_updated_at
    BEFORE UPDATE ON inventory_stock_levels
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_suppliers_updated_at
    BEFORE UPDATE ON inventory_suppliers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_purchase_orders_updated_at
    BEFORE UPDATE ON inventory_purchase_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();