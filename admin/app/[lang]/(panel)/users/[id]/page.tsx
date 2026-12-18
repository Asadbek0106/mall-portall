"use client";

import { useParams } from "next/navigation";

import UserForm from "../../../../../components/UserForm";

export default function EditUserPage() {
  const { id } = useParams<{ id: string }>();
  return <UserForm key={id} id={Number(id) || -1} />;
}
