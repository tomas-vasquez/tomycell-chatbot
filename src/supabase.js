import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_ANON_KEY
);

export default supabase;

async function buscarOrden(orderNumber) {
  const consulta = supabase
    .from("repair_requests")
    .select(`
      order_number,
      client_name,
      device_brand,
      device_model,
      device_entry_note,
      device_timeline,
      created_at,
      updated_at,
      workshops ( name, address ),
      credentials!repair_requests_technician_designed_id_fkey ( name )
    `);

  const { data, error } = await consulta.eq("order_number", orderNumber).maybeSingle();

  if (data) return { data, error: null };
  if (error) return { data: null, error };

  return { data: null, error: null };
}

export async function getRepairByOrder({ orderNumber }) {
  let resultado = await buscarOrden(orderNumber);

  if (!resultado.data && !resultado.error && orderNumber.startsWith("ORD-")) {
    resultado = await buscarOrden(orderNumber.slice(4));
  }

  if (!resultado.data && !resultado.error) {
    const { data: likeData, error: likeError } = await supabase
      .from("repair_requests")
      .select("order_number")
      .ilike("order_number", `%${orderNumber.replace(/^ORD-/i, "")}%`)
      .maybeSingle();

    if (likeData) {
      resultado = await buscarOrden(likeData.order_number);
    }
  }

  if (resultado.error) {
    return {
      exito: false,
      mensaje: "Ocurrió un error al buscar la orden. Intenta de nuevo.",
      error: resultado.error.message,
    };
  }

  if (!resultado.data) {
    return {
      exito: false,
      mensaje: `No encontré ninguna orden con el número "${orderNumber}". Revisá que el número sea correcto.`,
    };
  }

  const data = resultado.data;
  const timeline = Array.isArray(data.device_timeline) ? data.device_timeline : [];
  const ultimoEstado = timeline.length > 0 ? timeline[timeline.length - 1] : null;

  return {
    exito: true,
    orden: data.order_number,
    cliente: data.client_name,
    equipo: `${data.device_brand || ""} ${data.device_model || ""}`.trim() || "No especificado",
    estado: ultimoEstado?.title || "Registrada",
    detalle: ultimoEstado?.description || "La orden fue registrada y está siendo procesada.",
    tecnico: data.credentials?.name || "Sin asignar",
    taller: data.workshops?.name || "No especificado",
    direccion_taller: data.workshops?.address || "",
    nota_ingreso: data.device_entry_note || "",
    fecha_creacion: data.created_at,
    ultima_actualizacion: data.updated_at,
  };
}
