import pathlib
import sqlite3
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "migrations"

UPDATE_PAID = """UPDATE orders
SET payment_status = 'paid', provider_payment_id = ?,
    paid_at = COALESCE(paid_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
WHERE order_id = ? AND amount_paise = ?
  AND (payment_status IN ('created','authorized')
       OR (payment_status = 'paid' AND provider_payment_id = ?))"""

INSERT_TOKEN = """INSERT INTO download_tokens
(token_id, order_id, product_id, token_hash, expires_at, max_downloads)
SELECT ?, order_id, product_id, ?, ?, 3
FROM orders
WHERE order_id = ? AND payment_status = 'paid' AND provider_payment_id = ?"""


class DownloadTokenSchemaTests(unittest.TestCase):
    def setUp(self):
        self.db = sqlite3.connect(":memory:")
        self.db.execute("PRAGMA foreign_keys = ON")
        self.db.executescript((MIGRATIONS / "0001_orders_and_download_tokens.sql").read_text())
        self.db.executescript((MIGRATIONS / "0002_one_token_per_order.sql").read_text())
        self.db.execute(
            """INSERT INTO orders
            (order_id, provider, provider_order_id, product_id, amount_paise, currency)
            VALUES ('internal-1', 'razorpay', 'provider-1',
                    'ai-tools-guide-2026', 4900, 'INR')"""
        )

    def tearDown(self):
        self.db.close()

    def test_paid_order_can_receive_one_matching_token(self):
        with self.db:
            changed = self.db.execute(UPDATE_PAID, ("pay-1", "internal-1", 4900, "pay-1")).rowcount
            inserted = self.db.execute(INSERT_TOKEN, ("tok-1", "hash-1", 9999999999, "internal-1", "pay-1")).rowcount
        self.assertEqual(changed, 1)
        self.assertEqual(inserted, 1)
        token = self.db.execute(
            "SELECT order_id, product_id, max_downloads FROM download_tokens WHERE token_id = 'tok-1'"
        ).fetchone()
        self.assertEqual(token, ("internal-1", "ai-tools-guide-2026", 3))

    def test_wrong_payment_cannot_insert_token(self):
        with self.db:
            self.db.execute(UPDATE_PAID, ("pay-1", "internal-1", 4900, "pay-1"))
            inserted = self.db.execute(INSERT_TOKEN, ("tok-bad", "hash-bad", 9999999999, "internal-1", "pay-other")).rowcount
        self.assertEqual(inserted, 0)
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM download_tokens").fetchone()[0], 0)

    def test_unique_index_rejects_second_token_for_same_order(self):
        with self.db:
            self.db.execute(UPDATE_PAID, ("pay-1", "internal-1", 4900, "pay-1"))
            self.db.execute(INSERT_TOKEN, ("tok-1", "hash-1", 9999999999, "internal-1", "pay-1"))
        with self.assertRaises(sqlite3.IntegrityError):
            with self.db:
                self.db.execute(INSERT_TOKEN, ("tok-2", "hash-2", 9999999999, "internal-1", "pay-1"))
        self.assertEqual(self.db.execute("SELECT COUNT(*) FROM download_tokens").fetchone()[0], 1)


    def test_wrong_amount_cannot_mark_order_paid(self):
        with self.db:
            changed = self.db.execute(UPDATE_PAID, ("pay-1", "internal-1", 1, "pay-1")).rowcount
        self.assertEqual(changed, 0)
        status = self.db.execute("SELECT payment_status FROM orders WHERE order_id = 'internal-1'").fetchone()[0]
        self.assertEqual(status, "created")

    def test_failed_order_cannot_be_settled(self):
        self.db.execute("UPDATE orders SET payment_status = 'failed' WHERE order_id = 'internal-1'")
        with self.db:
            changed = self.db.execute(UPDATE_PAID, ("pay-1", "internal-1", 4900, "pay-1")).rowcount
        self.assertEqual(changed, 0)
        status = self.db.execute("SELECT payment_status FROM orders WHERE order_id = 'internal-1'").fetchone()[0]
        self.assertEqual(status, "failed")


if __name__ == "__main__":
    unittest.main()
