import { Route, Routes } from 'react-router-dom'
import SplashPage from './SplashPage'
import Questionnaire from './components/questionnaire/Questionnaire'
import ComparisonRoute from './components/comparison/comparison-route'
import Report from './components/report/Report'
import PdfPreview from './components/report/PdfPreview'
import { PlanResultProvider } from './components/comparison/plan-result-context'
import { SelectedPlanProvider } from './components/comparison/selected-plan-context'
import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/sonner";
import { useLeaveWarning } from './components/layout/use-leave-warning'

const ComparisonDev = lazy(() => import("@/components/comparison/ComparisonDev"));

/** Rendered inside the providers so that the warning can see the generated result. */
function LeaveWarning() {
  useLeaveWarning()
  return null
}

function App() {
  return (
    <PlanResultProvider>
      <LeaveWarning />
      <SelectedPlanProvider>
        <Suspense fallback={<div>Loading...</div>}>
          <Routes>
            <Route path="/" element={<SplashPage />} />
            <Route path="/questionnaire" element={<Questionnaire />} />
            <Route path="/comparison" element={<ComparisonRoute />} />
            <Route path="/report" element={<Report />} />
            <Route path="/pdf-preview" element={<PdfPreview />} />
            {/* Dev-only route */}
            {import.meta.env.DEV && (
              <Route path="/dev/comparison" element={<ComparisonDev />} />
            )}
          </Routes>
        </Suspense>
        <Toaster theme="system" position="top-right" richColors />
      </SelectedPlanProvider>
    </PlanResultProvider>
  )
}

export default App