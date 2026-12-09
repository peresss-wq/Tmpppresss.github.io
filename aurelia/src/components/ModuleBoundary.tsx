import {Component,type ErrorInfo,type ReactNode} from 'react';

type Props={children:ReactNode;name:string;onExit:()=>void};
/** A failed lazy chunk should not turn the whole app into a blank screen. */
export class ModuleBoundary extends Component<Props,{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(error:Error,_info:ErrorInfo){console.error('Could not load Moonquill module:',error);}
  render(){if(this.state.failed)return <div className="module-error" role="alert"><h2>Could not open {this.props.name}.</h2><p>Check your connection, then reload the app. Your locally saved books and settings are not deleted.</p><button className="button dark" onClick={()=>window.location.reload()}>Reload app</button><button className="button outline" onClick={this.props.onExit}>Go back</button></div>;return this.props.children;}
}
