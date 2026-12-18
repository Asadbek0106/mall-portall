"use client";

import { useParams } from "next/navigation";

import BannerForm from "../../../../../../components/BannerForm";

export default function EditBannerPage() {
  const { id } = useParams<{ id: string }>();
  return <BannerForm key={id} id={Number(id) || -1} />;
}
