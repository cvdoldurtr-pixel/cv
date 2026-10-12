/** Şablon kimliğine göre doğru şablonu çizer (önizleme, PDF, ana sayfa vitrini ve küçük resimler aynı yolu kullanır). */
import { CVData } from '../../types/cv';
import ModernTemplate from './ModernTemplate';
import ClassicTemplate from './ClassicTemplate';
import SidebarTemplate from './SidebarTemplate';
import MinimalTemplate from './MinimalTemplate';
import AtsTemplate from './AtsTemplate';
import ConfigTemplate from './ConfigTemplate';
import { SPECS } from './templateSpecs';

export default function TemplateView({ data }: { data: CVData }) {
  switch (data.template) {
    case 'modern': return <ModernTemplate data={data} />;
    case 'classic': return <ClassicTemplate data={data} />;
    case 'sidebar': return <SidebarTemplate data={data} />;
    case 'minimal': return <MinimalTemplate data={data} />;
    case 'ats': return <AtsTemplate data={data} />;
    default: {
      const spec = SPECS[data.template];
      // Bilinmeyen/eski şablon kimliği: Modern'e düş
      return spec ? <ConfigTemplate data={data} spec={spec} /> : <ModernTemplate data={data} />;
    }
  }
}
