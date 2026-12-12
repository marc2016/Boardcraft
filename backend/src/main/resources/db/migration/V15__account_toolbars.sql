-- Which tools a person keeps in the toolbar of a board, and in which order.
-- See design.md of the change customize-toolbar. Without a row, the default bar.
CREATE TABLE account_toolbars (
    account_id uuid PRIMARY KEY REFERENCES accounts (id) ON DELETE CASCADE,
    -- {"order": [tool, …], "hidden": [tool, …]}; the web app knows the tools.
    layout     jsonb       NOT NULL,
    updated_at timestamptz NOT NULL
);
