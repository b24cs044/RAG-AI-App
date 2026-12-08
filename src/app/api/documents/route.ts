
import { NextResponse } from "next/server";
import { supabase } from "../../../lib/supabase";


export async function GET() {

  try {

    const { data, error } = await supabase
      .from("documents")
      .select("id, name, file_type, total_pages, created_at")
      .order("created_at", {
        ascending: false,
      });

    if (error) throw error;

    return NextResponse.json({
      success: true,
      documents: data,
    });

  } catch (error) {

    console.error(error);

    return NextResponse.json(
      { error: "Unable to retrieve documents" },
      { status: 500 }
    );
  }
}
