import type {Config} from 'tailwindcss';
export default {
  content:['./index.html','./src/**/*.{ts,tsx}'],
  theme:{extend:{
    colors:{
      canvas:'var(--bg-canvas)',
      surface1:'var(--surface-1)',
      surface2:'var(--surface-2)',
      lime:'var(--accent-lime)',
      limeInk:'var(--accent-lime-ink)',
      surfaceLight:'var(--surface-light)',
      textPrimary:'var(--text-primary)',
      textSecondary:'var(--text-secondary)',
      success:'var(--success)',
      warning:'var(--warning)',
      danger:'var(--danger)',
      info:'var(--info)',
      borderSubtle:'var(--line)'
    },
    borderRadius:{card:'28px',inner:'20px',pill:'999px',input:'14px'},
    fontFamily:{sans:['Plus Jakarta Sans','sans-serif']},
    fontSize:{page:['40px',{lineHeight:'44px',fontWeight:'500'}],kpi:['32px',{lineHeight:'36px',fontWeight:'600'}],caption:['12px',{lineHeight:'16px'}]}
  }},
  plugins:[]
} satisfies Config;
