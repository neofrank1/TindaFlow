<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->foreignId('store_id')->nullable()->constrained()->cascadeOnDelete();
            $table->index(['store_id', 'paid_at']);
            $table->index('paid_at');
        });

        DB::table('payments')->update([
            'store_id' => DB::table('orders')->select('store_id')->whereColumn('orders.id', 'payments.order_id'),
        ]);
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['store_id']);
            $table->dropIndex(['store_id', 'paid_at']);
            $table->dropIndex(['paid_at']);
            $table->dropColumn('store_id');
        });
    }
};
