/*
  Warnings:

  - A unique constraint covering the columns `[barcode]` on the table `products` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "ExpenseType" AS ENUM ('Gasto', 'Prestamo');

-- CreateEnum
CREATE TYPE "ExpenseStatus" AS ENUM ('Pendiente', 'Pagado');

-- AlterTable
ALTER TABLE "expenses" ADD COLUMN     "barber_id" INTEGER,
ADD COLUMN     "status" "ExpenseStatus",
ADD COLUMN     "type" "ExpenseType" NOT NULL DEFAULT 'Gasto';

-- AlterTable
ALTER TABLE "products" ADD COLUMN     "barcode" TEXT,
ADD COLUMN     "cost" DECIMAL(10,2);

-- CreateIndex
CREATE UNIQUE INDEX "products_barcode_key" ON "products"("barcode");

-- AddForeignKey
ALTER TABLE "expenses" ADD CONSTRAINT "expenses_barber_id_fkey" FOREIGN KEY ("barber_id") REFERENCES "barbers"("id") ON DELETE SET NULL ON UPDATE CASCADE;
