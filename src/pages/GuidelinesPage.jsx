
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

export default function Contact() {
    const [guidelines, setGuidelines] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let active = true;
        supabase
            .from("lab_guidelines")
            .select("id, title, content")
            .order("created_at", { ascending: false })
            .then(({ data, error }) => {
                if (!active) return;
                if (error) console.error("Gagal memuat panduan:", error);
                else setGuidelines(data || []);
                setLoading(false);
            });
        return () => { active = false; };
    }, []);

    return (
        <div className="contact-container">
            <h1>Panduan & Kontak Laboratorium</h1>

            <p className="contact-description">
                Ikuti panduan laboratorium sebelum menggunakan fasilitas dan peralatan.
            </p>

            <section className="guideline-list">
                {loading ? <p>Memuat panduan...</p> : guidelines.length === 0 ? (
                    <p>Panduan belum ditambahkan oleh Asisten Lab.</p>
                ) : guidelines.map((guideline) => (
                    <article className="generated-form-card guideline-card" key={guideline.id}>
                        <h2>{guideline.title}</h2>
                        <p>{guideline.content}</p>
                    </article>
                ))}
            </section>

            <div className="contact-card">
                <h2>Informasi Kontak</h2>

                <div className="contact-item">
                    <h3>Alamat</h3>
                    <p>Universitas Matana, Tangerang</p>
                </div>

                <div className="contact-item">
                    <h3>Email</h3>
                    <p>example@gmail.com</p>
                </div>

                <div className="contact-item">
                    <h3>Jam Operasional</h3>
                    <p>Senin - Jumat</p>
                    <p>10.00 - 17.00 WIB</p>
                </div>
            </div>
        </div>
    );
}
