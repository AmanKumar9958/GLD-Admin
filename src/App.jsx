import React from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from './components/layout/AdminLayout'
import { AuthProvider, ProtectedRoute } from './context/AuthContext'
import { ModalProvider } from './context/ModalContext'
import { Dashboard } from './pages/Dashboard'
import { Login } from './pages/Login'
import { Settings } from './pages/Settings'
import { Students } from './pages/Students'
import { CourseForm } from './pages/courses/CourseForm'
import { CourseList } from './pages/courses/CourseList'
import { TestList } from './pages/tests/TestList'
import { TestForm } from './pages/tests/TestForm'
import { QuestionManager } from './pages/tests/QuestionManager'
import { TestAttempts } from './pages/tests/TestAttempts'
import { TypingTestList } from './pages/typing/TypingTestList'
import { TypingTestForm } from './pages/typing/TypingTestForm'
import { TypingTestAttempts } from './pages/typing/TypingTestAttempts'
import { StudyMaterialManager } from './pages/materials/StudyMaterialManager'

const App = () => {
  return (
    <AuthProvider>
      <ModalProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="courses" element={<CourseList />} />
            <Route path="courses/new" element={<CourseForm />} />
            <Route path="courses/:id" element={<CourseForm />} />
            <Route path="tests" element={<TestList />} />
            <Route path="tests/new" element={<TestForm />} />
            <Route path="tests/:id/edit" element={<TestForm />} />
            <Route path="tests/:id/questions" element={<QuestionManager />} />
            <Route path="tests/:id/attempts" element={<TestAttempts />} />
            <Route path="typing-tests" element={<TypingTestList />} />
            <Route path="typing-tests/new" element={<TypingTestForm />} />
            <Route path="typing-tests/:id/edit" element={<TypingTestForm />} />
            <Route path="typing-tests/:id/attempts" element={<TypingTestAttempts />} />
            <Route path="study-material" element={<StudyMaterialManager />} />
            <Route path="students" element={<Students />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
      </BrowserRouter>
      </ModalProvider>
    </AuthProvider>
  )
}

export default App
