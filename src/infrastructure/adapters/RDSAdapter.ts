import { createPool, Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise';

interface RDSCredentials {
  host: string;
  user: string;
  password: string;
  database: string;
}

interface RDSAppointmentData {
  id: string;
  insuredId: string;
  scheduleId: number;
  countryISO: 'PE' | 'CL';
}

let pool: Pool | null = null;

export class RDSAdapter {
  private getCredentials(): RDSCredentials {
    if (
      !process.env.DB_HOST ||
      !process.env.DB_USER ||
      !process.env.DB_PASSWORD ||
      !process.env.DB_NAME
    ) {
      throw new Error(
        'Faltan variables de entorno esenciales de RDS (HOST, USER, PASSWORD, NAME).'
      );
    }

    return {
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    };
  }

  private async getPool(country: 'PE' | 'CL'): Promise<Pool> {
    if (pool) {
      console.log(`[RDS ${country}] Reutilizando pool de conexiones.`);
      return pool;
    }

    const creds = this.getCredentials();

    console.log(`[RDS ${country}] Creando nuevo pool de conexiones para HOST: ${creds.host}`);

    // Crea el pool de conexiones usando la API de promesas de mysql2
    pool = createPool({
      host: creds.host,
      user: creds.user,
      password: creds.password,
      database: creds.database,
      waitForConnections: true,
      connectionLimit: 1, // Limite bajo para Lambdas a menos que sea necesario aumentarlo
      queueLimit: 0,
    });

    return pool;
  }

  public async registerAppointment(
    appointment: RDSAppointmentData,
    country: 'PE' | 'CL'
  ): Promise<void> {
    const dbPool = await this.getPool(country);

    const sql = `
            INSERT INTO appointments (id, insuredId, scheduleId, countryISO, status, created_at) 
            VALUES (?, ?, ?, ?, 'completed', NOW());
        `;

    const values = [
      appointment.id,
      appointment.insuredId,
      appointment.scheduleId,
      appointment.countryISO,
    ];

    const [result] = await dbPool.execute<ResultSetHeader>(sql, values);

    if (result.affectedRows === 0) {
      throw new Error(
        `[RDS ${country}] Error al insertar la cita ${appointment.id}: 0 filas afectadas.`
      );
    }

    console.log(`[RDS ${country}] Agendamiento ${appointment.id} registrado con éxito.`);
  }
}
