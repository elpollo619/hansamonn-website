import React from 'react';
import { motion } from 'framer-motion';
import { Mail, GraduationCap, Award, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import MemberPortrait from '@/components/MemberPortrait';
import { useTranslation } from '@/i18n';

const TeamMember = ({ member, index }) => {
  const { tr } = useTranslation();
  const Icon = member.icon ?? null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay: (index % 4) * 0.08 }}
      viewport={{ once: true }}
      className="bg-white overflow-hidden border border-gray-100 hover:border-gray-300 transition-colors group flex flex-col"
    >
      {/* Photo */}
      <div className="relative overflow-hidden aspect-[4/5] bg-gray-100">
        <MemberPortrait member={member} imgClassName="group-hover:scale-105 transition-transform duration-700" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0D1B2B]/70 via-[#0D1B2B]/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

        {/* Role icon badge */}
        {Icon && (
          <div className="absolute top-4 right-4 w-10 h-10 bg-white/90 flex items-center justify-center">
            <Icon size={18} style={{ color: 'var(--brand-color, #1F497D)' }} />
          </div>
        )}

        {/* Hover overlay buttons */}
        <div className="absolute bottom-4 left-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center gap-2">
          <a
            href={`mailto:${member.email || 'office@reto-amonn.ch'}`}
            onClick={(e) => e.stopPropagation()}
            className="w-10 h-10 bg-white flex items-center justify-center hover:bg-gray-100 transition-colors"
            title={tr('E-Mail an {name}', { name: member.name })}
          >
            <Mail size={16} style={{ color: 'var(--brand-color, #1F497D)' }} />
          </a>
          <Link
            to={`/team/${member.slug}`}
            className="flex-1 h-10 bg-white px-3 flex items-center justify-center gap-1.5 hover:bg-gray-100 transition-colors text-sm font-semibold"
            style={{ color: 'var(--brand-color, #1F497D)' }}
          >
            {tr('Profil ansehen')} <ArrowRight size={12} />
          </Link>
        </div>
      </div>

      {/* Info */}
      <div className="p-4 sm:p-6 flex flex-col flex-1">
        <h3 className="font-display text-lg sm:text-xl font-semibold leading-tight text-[#121D2B]">{member.name}</h3>
        <p className="text-[13px] sm:text-sm font-medium leading-snug mt-1 mb-3 sm:mb-4" style={{ color: 'var(--brand-color, #1F497D)' }}>{tr(member.position)}</p>

        {(member.education || member.experience) && (
          <div className="space-y-1.5 mb-4 text-xs text-gray-600">
            {member.education && (
              <div className="flex items-center gap-2">
                <GraduationCap size={13} className="flex-shrink-0 text-gray-400" />
                <span>{tr(member.education)}</span>
              </div>
            )}
            {member.experience && (
              <div className="flex items-center gap-2">
                <Award size={13} className="flex-shrink-0 text-gray-400" />
                <span>{tr(member.experience)}</span>
              </div>
            )}
          </div>
        )}

        <p className="hidden sm:block text-gray-600 text-sm leading-relaxed line-clamp-3 mb-5">
          {tr(member.description)}
        </p>

        <Link
          to={`/team/${member.slug}`}
          className="mt-auto inline-flex items-center gap-1.5 text-[13px] sm:text-sm font-semibold hover:gap-2.5 transition-all"
          style={{ color: 'var(--brand-color, #1F497D)' }}
        >
          {tr('Profil ansehen')} <ArrowRight size={14} />
        </Link>
      </div>
    </motion.div>
  );
};

export default TeamMember;
