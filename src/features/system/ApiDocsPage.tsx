import {Card} from '../../components/ui';
import spec from '../../../docs/openapi.yaml?raw';
export default function ApiDocsPage(){return <div className="page"><div className="page-head"><div><small className="eyebrow">DEVELOPER REFERENCE</small><h1>API documentation</h1><p>PayLime browser demo REST contract · /api/v1</p></div></div><Card><pre className="api-spec">{spec}</pre></Card></div>;}