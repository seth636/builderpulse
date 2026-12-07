import { getBusiness } from '@/lib/command/businesses';
import { getProjects } from '@/lib/command/db';
import { sampleProjects } from '@/lib/command/sample';
import ProjectBoard from '@/components/command/ProjectBoard';

export const dynamic = 'force-dynamic';

export default async function ProjectsPage({ searchParams }: { searchParams: { b?: string } }) {
  const biz = getBusiness(searchParams.b);
  const rows = await getProjects(biz.id);
  const live = !!rows && rows.length > 0;
  const projects = live ? rows! : sampleProjects(biz.id);
  return (
    <div className="space-y-[14px]">
      <div>
        <h1 className="text-[26px] font-medium tracking-[-0.01em]">{projects.filter(p => p.status === 'active').length} active projects</h1>
        <p className="text-[13px] mt-1" style={{ color: 'var(--cc-text-2)' }}>Side projects, internal builds and client builds. Drag the slider to log progress.</p>
      </div>
      <ProjectBoard projects={projects} business={biz.id} sample={!live} />
    </div>
  );
}
