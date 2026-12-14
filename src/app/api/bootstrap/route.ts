import { NextResponse } from 'next/server';
import { getSessionFromCookies } from '@/lib/session';
import { getSupabaseAdmin } from '@/lib/supabase-admin';
import {
  fetchAllProductsFromSupabase,
  fetchExchangesFromSupabase,
  fetchNotificationsFromSupabase,
  fetchOrdersFromSupabase,
  fetchReportsFromSupabase,
  fetchUserCartFromSupabase,
  fetchUserWishlistFromSupabase,
  fetchVerificationsFromSupabase,
  mapDbInstitution,
  mapDbUserToAppUser,
} from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const sb = getSupabaseAdmin();
    const session = getSessionFromCookies();

    const [{ data: instRows, error: instErr }, products] = await Promise.all([
      sb.from('institutions').select('*').order('name', { ascending: true }),
      fetchAllProductsFromSupabase(session?.role === 'admin'),
    ]);

    if (instErr) {
      return NextResponse.json(
        { success: false, error: `Failed to load institutions: ${instErr.message}` },
        { status: 500 }
      );
    }

    const institutions = (instRows || []).map(mapDbInstitution);
    const instById = new Map((instRows || []).map((i) => [i.id, i]));
    const productsById = new Map(products.map((p) => [p.id, p]));

    if (!session) {
      return NextResponse.json({
        success: true,
        currentUser: null,
        institutions,
        products,
        cart: [],
        wishlist: [],
        orders: [],
        notifications: [],
        exchanges: [],
        verifications: [],
        productReports: [],
      });
    }

    const { data: profileRow, error: profErr } = await sb
      .from('users')
      .select('*')
      .eq('id', session.userId)
      .maybeSingle();

    if (profErr) {
      return NextResponse.json(
        { success: false, error: `Failed to load user profile: ${profErr.message}` },
        { status: 500 }
      );
    }

    if (!profileRow) {
      return NextResponse.json({
        success: true,
        currentUser: null,
        institutions,
        products,
        cart: [],
        wishlist: [],
        orders: [],
        notifications: [],
        exchanges: [],
        verifications: [],
        productReports: [],
      });
    }

    const currentUser = mapDbUserToAppUser(
      profileRow,
      instById.get(profileRow.institution_id) || null
    );
    const isAdmin = currentUser.role === 'admin';

    const [cart, wishlist, orders, notifications, exchanges, verifications, productReports] =
      await Promise.all([
        fetchUserCartFromSupabase(currentUser.id, productsById),
        fetchUserWishlistFromSupabase(currentUser.id),
        fetchOrdersFromSupabase(currentUser.id, isAdmin, productsById),
        fetchNotificationsFromSupabase(currentUser.id),
        fetchExchangesFromSupabase(currentUser.id, productsById),
        fetchVerificationsFromSupabase(currentUser.id, isAdmin),
        fetchReportsFromSupabase(isAdmin),
      ]);

    return NextResponse.json({
      success: true,
      currentUser,
      institutions,
      products,
      cart,
      wishlist,
      orders,
      notifications,
      exchanges,
      verifications,
      productReports,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : 'Database bootstrap failed.';
    console.error('[API /api/bootstrap Error]', error);
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
