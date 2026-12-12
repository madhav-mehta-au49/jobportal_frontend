import { api } from '@/app/services/api';

export interface CareerPlan {
  id: number;
  title: string;
  slug: string;
  price: number;
  currency: string;
  description: string;
  features: string[];
  badge: string | null;
  session_minutes: number;
  is_active: boolean;
}

export interface CareerPlanAppointment {
  id: number;
  scheduled_at: string | null;
  duration_minutes: number;
  meeting_link: string | null;
  google_event_id?: string | null;
  status: string;
  slot_label?: string;
}

export interface CareerPlanPurchase {
  id: number;
  career_plan_id: number;
  amount: number;
  currency: string;
  status: string;
  purchased_at: string | null;
  career_plan: CareerPlan;
  appointment: CareerPlanAppointment | null;
  purchase_state: 'active' | 'used';
  appointment_state: 'none' | 'scheduled' | 'confirmed' | 'passed' | 'cancelled' | 'completed';
}

export const careerPlanService = {
  async getPlans(): Promise<CareerPlan[]> {
    const res = await api.get('/career-plans');
    return res.data.data.plans;
  },

  async checkout(careerPlanId: number, amount: number, billingAddressId?: number | null): Promise<any> {
    const body: Record<string, unknown> = {
      career_plan_id: careerPlanId,
      amount,
    };
    if (typeof billingAddressId === 'number') {
      body.billing_address_id = billingAddressId;
    }
    const res = await api.post('/career-plans/checkout', body);
    return res.data.data;
  },

  async purchaseWithPoints(careerPlanId: number, billingAddressId?: number | null): Promise<any> {
    const body: Record<string, unknown> = { career_plan_id: careerPlanId };
    if (typeof billingAddressId === 'number') {
      body.billing_address_id = billingAddressId;
    }
    const res = await api.post('/career-plans/purchase', body);
    return res.data.data;
  },

  async getMyPurchases(): Promise<CareerPlanPurchase[]> {
    const res = await api.get('/career-plans/my-purchases');
    return res.data.data.purchases;
  },

  async getAvailableSlots(
    purchaseId: number,
    date: string
  ): Promise<{ slots: string[]; timezone: string }> {
    const res = await api.get('/career-plans/appointments/slots', {
      params: { purchase_id: purchaseId, date },
    });
    return res.data.data;
  },

  async bookAppointment(purchaseId: number, scheduledAtIso: string): Promise<any> {
    const res = await api.post('/career-plans/appointments', {
      purchase_id: purchaseId,
      scheduled_at: scheduledAtIso,
    });
    return res.data.data;
  },

  async rescheduleAppointment(id: number, scheduledAtIso: string): Promise<any> {
    const res = await api.put(`/career-plans/appointments/${id}`, {
      scheduled_at: scheduledAtIso,
    });
    return res.data.data;
  },

  async cancelAppointment(id: number): Promise<any> {
    const res = await api.delete(`/career-plans/appointments/${id}`);
    return res.data.data;
  },
};

export const submitCareerPlanLead = async (payload: {
  phone: string;
  career_plan_id: number;
  name?: string;
  source?: string;
}): Promise<any> => {
  const res = await api.post('/career-plans/leads', payload);
  return res.data.data;
};

export default careerPlanService;
