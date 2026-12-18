"use client";

import { useParams } from "next/navigation";

import PromotionForm from "../../../../../components/PromotionForm";

export default function EditPromotionPage() {
  const { id } = useParams<{ id: string }>();
  return <PromotionForm key={id} id={Number(id) || -1} />;
}
