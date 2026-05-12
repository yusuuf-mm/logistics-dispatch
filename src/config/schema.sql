CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users (dispatchers, managers, admins)
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  role VARCHAR(20) CHECK (role IN ('dispatcher', 'driver', 'operations_manager', 'admin')),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Drivers
CREATE TABLE drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  name VARCHAR(100) NOT NULL,
  status VARCHAR(20) DEFAULT 'available',
  created_at TIMESTAMP DEFAULT NOW()
);

-- Deliveries
CREATE TABLE deliveries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  driver_id UUID REFERENCES drivers(id),
  dispatcher_id UUID REFERENCES users(id),
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN (
    'pending','assigned','in_transit',
    'delayed','escalated','delivered',
    'failed','cancelled'
  )),
  is_escalated BOOLEAN DEFAULT FALSE,
  failed_attempts INT DEFAULT 0,
  eta TIMESTAMP,
  last_status_update TIMESTAMP DEFAULT NOW(),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Escalations
CREATE TABLE escalations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  delivery_id UUID REFERENCES deliveries(id),
  reason VARCHAR(50) CHECK (reason IN (
    'overdue_by_30_mins',
    'stale_status',
    'repeated_failure'
  )),
  severity INT DEFAULT 1,
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open','resolved')),
  resolved_by UUID REFERENCES users(id),
  resolution_note TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Notifications
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES users(id),
  escalation_id UUID REFERENCES escalations(id),
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW()
);
