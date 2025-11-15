import { AvatarPreview } from '../components/AvatarPreview';
import { Controls } from '../components/Controls';

export default function Page() {
  return (
    <div className="max-w-7xl mx-auto p-4 space-y-4">
      <div id="preview" className="">
        <AvatarPreview />
      </div>
      <Controls canvasSelector="#preview" />
    </div>
  );
}
