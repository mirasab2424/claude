package kz.lifeplan.mobile.data

import androidx.room.ColumnInfo
import androidx.room.Dao
import androidx.room.Database
import androidx.room.Entity
import androidx.room.PrimaryKey
import androidx.room.Query
import androidx.room.RoomDatabase
import androidx.room.Upsert

/** Запись контракта хранится как JSON: новые поля сервера не требуют миграций и не теряются. */
@Entity(tableName = "records")
data class RecordRow(@PrimaryKey val key: String, val tbl: String, val id: String, val json: String)

/**
 * Неотправленные правки: JSON «поле → время правки». [held] — почему сервер не принял запись: хранится, но сама не отправляется,
 * пока её не поправят. [full] — запись уже отправляли целиком.
 */
@Entity(tableName = "dirty")
data class DirtyRow(@PrimaryKey val key: String, val tbl: String, val id: String, val fields: String, val held: String? = null, @ColumnInfo(name = "is_full") val full: Boolean = false)

@Entity(tableName = "meta")
data class MetaRow(@PrimaryKey val key: String, val value: String)

@Dao
interface PlannerDao {
    @Query("SELECT * FROM records") suspend fun records(): List<RecordRow>
    @Upsert suspend fun putRecords(rows: List<RecordRow>)
    @Query("DELETE FROM records") suspend fun clearRecords()

    @Query("SELECT * FROM dirty WHERE held IS NULL ORDER BY rowid LIMIT :limit") suspend fun dirty(limit: Int): List<DirtyRow>
    @Query("SELECT * FROM dirty WHERE `key` = :key") suspend fun dirty(key: String): DirtyRow?
    @Query("SELECT COUNT(*) FROM dirty") suspend fun dirtyCount(): Int
    @Query("SELECT * FROM dirty") suspend fun allDirty(): List<DirtyRow>
    @Query("SELECT COUNT(*) FROM dirty WHERE held IS NOT NULL") suspend fun heldCount(): Int
    @Upsert suspend fun putDirty(rows: List<DirtyRow>)
    @Query("DELETE FROM dirty WHERE `key` = :key") suspend fun deleteDirty(key: String)
    @Query("DELETE FROM dirty") suspend fun clearDirty()

    @Query("SELECT value FROM meta WHERE `key` = :key") suspend fun meta(key: String): String?
    @Upsert suspend fun putMeta(row: MetaRow)
    @Query("DELETE FROM meta") suspend fun clearMeta()
}

@Database(entities = [RecordRow::class, DirtyRow::class, MetaRow::class], version = 1)
abstract class PlannerDb : RoomDatabase() {
    abstract fun dao(): PlannerDao
}
